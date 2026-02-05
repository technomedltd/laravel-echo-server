var fs = require('fs');
var http = require('http');
var https = require('https');
var express = require('express');
var url = require('url');
import { Server as SocketIOServer } from 'socket.io';
import { Log } from './log';

export class Server {
    /**
     * The http server.
     *
     * @type {any}
     */
    public express: any;

    /**
     * Socket.io server instance.
     *
     * @type {SocketIOServer}
     */
    public io: SocketIOServer;

    /**
     * Create a new server instance.
     */
    constructor(private options) { }

    /**
     * Start the Socket.io server.
     *
     * @return {void}
     */
    init(): Promise<any> {
        return new Promise((resolve, reject) => {
            this.serverProtocol().then(() => {
                let host = this.options.host || 'localhost';
                Log.success(`Running at ${host} on port ${this.getPort()}`);

                resolve(this.io);
            }, error => reject(error));
        });
    }

    /**
     * Sanitize the port number from any extra characters
     *
     * @return {number}
     */
    getPort() {
        let portRegex = /([0-9]{2,5})[\/]?$/;
        let portToUse = String(this.options.port).match(portRegex); // index 1 contains the cleaned port number only
        if (!portToUse || !portToUse[1]) {
            Log.error(`Invalid port configuration: ${this.options.port}`);
            throw new Error(`Invalid port: ${this.options.port}`);
        }
        const port = Number(portToUse[1]);
        if (isNaN(port) || port < 1 || port > 65535) {
            Log.error(`Port out of range: ${port}`);
            throw new Error(`Port out of range: ${port}`);
        }
        return port;
    }

    /**
     * Select the http protocol to run on.
     *
     * @return {Promise<any>}
     */
    serverProtocol(): Promise<any> {
        return new Promise((resolve, reject) => {
            if (this.options.protocol == 'https') {
                this.secure().then(() => {
                    resolve(this.httpServer(true));
                }, error => reject(error));
            } else {
                resolve(this.httpServer(false));
            }
        });
    }

    /**
     * Load SSL 'key' & 'cert' files if https is enabled.
     *
     * @return {void}
     */
    secure(): Promise<any> {
        return new Promise((resolve, reject) => {
            if (!this.options.sslCertPath || !this.options.sslKeyPath) {
                reject('SSL paths are missing in server config.');
            }

            Object.assign(this.options, {
                cert: fs.readFileSync(this.options.sslCertPath),
                key: fs.readFileSync(this.options.sslKeyPath),
                ca: (this.options.sslCertChainPath) ? fs.readFileSync(this.options.sslCertChainPath) : '',
                passphrase: this.options.sslPassphrase,
            });

            resolve(this.options);
        });
    }

    /**
     * Create a socket.io server.
     *
     * @return {any}
     */
    httpServer(secure: boolean) {
        this.express = express();
        this.express.use((req, res, next) => {
            for (var header in this.options.headers) {
                res.setHeader(header, this.options.headers[header]);
            }
            next();
        });

        if (secure) {
            var httpServer = https.createServer(this.options, this.express);
        } else {
            var httpServer = http.createServer(this.express);
        }

        const port = this.getPort();
        const host = this.options.host || null;

        // Add error handling for port binding
        httpServer.on('error', (error: any) => {
            if (error.code === 'EADDRINUSE') {
                Log.error(`Port ${port} is already in use.`);
                Log.error(`Another process is using this port. Please:`);
                Log.error(`  1. Stop the existing server: laravel-echo-server stop`);
                Log.error(`  2. Or use a different port in your configuration`);
                Log.error(`  3. Or use --force to stop the existing server and start a new one`);
            } else {
                Log.error(`Server error: ${error.message}`);
            }
            process.exit(1);
        });

        httpServer.listen(port, host, () => {
            if (this.options.devMode) {
                Log.info(`HTTP server listening on ${host || '0.0.0.0'}:${port}`);
            }
        });

        this.authorizeRequests();

        // Merge socketio options with backward compatibility settings
        // Socket.IO v4 uses Engine.IO v4, but we need to support v2 clients (EIO=3)
        const socketioOptions = {
            ...this.options.socketio,
            // Enable backward compatibility with Socket.IO v2 clients (Engine.IO v3)
            // This allows clients using EIO=3 to connect to the v4 server
            allowEIO3: true
        };
        
        // Only set CORS if not already configured by user
        if (!socketioOptions.cors) {
            socketioOptions.cors = {
                origin: "*",
                methods: ["GET", "POST"],
                credentials: true
            };
        }

        return this.io = new SocketIOServer(httpServer, socketioOptions);
    }

    /**
     * Attach global protection to HTTP routes, to verify the API key.
     */
    authorizeRequests(): void {
        this.express.param('appId', (req, res, next) => {
            if (!this.canAccess(req)) {
                return this.unauthorizedResponse(req, res);
            }

            next();
        });
    }

    /**
     * Check is an incoming request can access the api.
     *
     * @param  {any} req
     * @return {boolean}
     */
    canAccess(req: any): boolean {
        let appId = this.getAppId(req);
        let key = this.getAuthKey(req);

        if (key && appId) {
            let client = this.options.clients.find((client) => {
                return client.appId === appId;
            });

            if (client) {
                return client.key === key;
            }
        }

        return false;
    }

    /**
     * Get the appId from the URL
     *
     * @param  {any} req
     * @return {string|boolean}
     */
    getAppId(req: any): (string | boolean) {
        if (req.params.appId) {
            return req.params.appId;
        }

        return false;
    }

    /**
     * Get the api token from the request.
     *
     * @param  {any} req
     * @return {string|boolean}
     */
    getAuthKey(req: any): (string | boolean) {
        if (req.headers.authorization) {
            return req.headers.authorization.replace('Bearer ', '');
        }

        if (url.parse(req.url, true).query.auth_key) {
            return url.parse(req.url, true).query.auth_key
        }

        return false;

    }

    /**
     * Handle unauthorized requests.
     *
     * @param  {any} req
     * @param  {any} res
     * @return {boolean}
     */
    unauthorizedResponse(req: any, res: any): boolean {
        res.statusCode = 403;
        res.json({ error: 'Unauthorized' });

        return false;
    }
}

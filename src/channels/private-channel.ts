let url = require('url');
import { Channel } from './channel';
import { Log } from './../log';

export class PrivateChannel {
    /**
     * Create a new private channel instance.
     */
    constructor(private options: any) { }

    /**
     * Send authentication request to application server.
     */
    authenticate(socket: any, data: any): Promise<any> {
        const authUrl = this.authHost(socket) + this.options.authEndpoint;
        const headers: any = (data.auth && data.auth.headers) ? { ...data.auth.headers } : {};
        
        // Prepare headers
        headers['Cookie'] = headers['Cookie'] || socket.request.headers.cookie;
        headers['X-Requested-With'] = 'XMLHttpRequest';
        headers['Content-Type'] = 'application/x-www-form-urlencoded';

        if (this.options.devMode) {
            Log.info(`[${new Date().toISOString()}] - Sending auth request to: ${authUrl}\n`);
        }

        return this.serverRequest(socket, authUrl, headers, { channel_name: data.channel });
    }

    /**
     * Get the auth host based on the Socket.
     */
    protected authHost(socket: any): string {
        let authHosts = (this.options.authHost) ?
            this.options.authHost : this.options.host;

        if (typeof authHosts === "string") {
            authHosts = [authHosts];
        }

        let authHostSelected = authHosts[0] || 'http://localhost';

        if (socket.request.headers.referer) {
            let referer = url.parse(socket.request.headers.referer);

            for (let authHost of authHosts) {
                authHostSelected = authHost;

                if (this.hasMatchingHost(referer, authHost)) {
                    authHostSelected = `${referer.protocol}//${referer.host}`;
                    break;
                }
            };
        }

        if (this.options.devMode) {
            Log.error(`[${new Date().toISOString()}] - Preparing authentication request to: ${authHostSelected}`);
        }

        return authHostSelected;
    }

    /**
     * Check if there is a matching auth host.
     */
    protected hasMatchingHost(referer: any, host: any): boolean {
        return (referer.hostname && referer.hostname.substr(referer.hostname.indexOf('.')) === host) ||
            `${referer.protocol}//${referer.host}` === host ||
            referer.host === host;
    }

    /**
     * Send a request to the server using native fetch.
     */
    protected serverRequest(socket: any, url: string, headers: any, formData: any): Promise<any> {
        const formBody = new URLSearchParams();
        Object.keys(formData).forEach(key => {
            formBody.append(key, formData[key]);
        });

        return fetch(url, {
            method: 'POST',
            headers: headers,
            body: formBody.toString(),
        }).then(async (response) => {
            if (response.status !== 200) {
                const errorText = await response.text();
                if (this.options.devMode) {
                    Log.warning(`[${new Date().toISOString()}] - ${socket.id} could not be authenticated to ${formData.channel_name}`);
                    Log.error(errorText);
                }
                throw { reason: `Client can not be authenticated, got HTTP status ${response.status}`, status: response.status };
            }

            const text = await response.text();
            if (this.options.devMode) {
                Log.info(`[${new Date().toISOString()}] - ${socket.id} authenticated for: ${formData.channel_name}`);
            }

            try {
                return JSON.parse(text);
            } catch (e) {
                return text;
            }
        }, (error) => {
            // Network/fetch errors only — not re-thrown HTTP status errors
            if (this.options.devMode) {
                Log.error(`[${new Date().toISOString()}] - Error authenticating ${socket.id} for ${formData.channel_name}`);
                Log.error(error);
            }
            throw { reason: 'Error sending authentication request.', status: 0 };
        });
    }
}

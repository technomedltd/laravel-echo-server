import { Cli } from './cli';

let cli = new Cli();

const configOption = {
    config: { type: "string", describe: "The config file to use." },
    dir: { type: "string", describe: "The working directory to use." }
};

const yargs = require('yargs').default;

yargs(process.argv.slice(2))
    .scriptName('')
    .usage("Usage: laravel-echo-server <command> [options]")
    .command("start",               "Starts the server.",                            {
        ...configOption,
        force: { type: "boolean", describe: "If a server is already running, stop it." },
        dev: { type: "boolean", describe: "Run in dev mode." }
    }, argv => cli.start(argv))
    .command("stop",                "Stops the server.",                             configOption, argv => cli.stop(argv))
    .command(["configure", "init"], "Creates a custom config file.",                 {
        config: { type: "string", default: "laravel-echo-server.json", describe: "The name of the config file to create." }
    }, argv => cli.configure(argv)) // Has an alias of "init" for backwards compatibility, remove in next version
    .command("client:add [id]",     "Register a client that can make api requests.", configOption, argv => cli.clientAdd(argv))
    .command("client:remove [id]",  "Remove a registered client.",                   configOption, argv => cli.clientRemove(argv))
    .demandCommand(1, "Please provide a valid command.")
    .help("help")
    .alias("help", "h")
    .parse();

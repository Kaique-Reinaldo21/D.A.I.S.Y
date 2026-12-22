import { spawn } from "node:child_process";
import type { Tool } from "../core/tool";

interface Application {
    command: string;
    args: readonly string[];
}

const applications = new Map<string, Application>([
    ["brave", { command: "/usr/bin/brave-browser", args: [] }],
    ["firefox", { command: "/usr/bin/flatpak", args: ["run", "org.mozilla.firefox"] }],
    ["vscode", { command: "/usr/bin/flatpak", args: ["run", "com.visualstudio.code"] }],
    ["terminal", { command: "/usr/bin/gnome-terminal", args: [] }],
    ["discord", { command: "/snap/bin/discord", args: [] }],
    ["steam", { command: "/usr/bin/flatpak", args: ["run", "com.valvesoftware.Steam"] }]
]);

const commandPrefix = /^(?:open_application|open|abrir|abra)(?:\s+|$)/;

function launch(application: Application): Promise<void> {
    const env: NodeJS.ProcessEnv = {};
    for (const name of [
        "HOME", "USER", "LANG", "DISPLAY", "WAYLAND_DISPLAY", "XAUTHORITY",
        "XDG_RUNTIME_DIR", "XDG_SESSION_TYPE", "XDG_DATA_DIRS", "DBUS_SESSION_BUS_ADDRESS"
    ]) {
        if (process.env[name] !== undefined) env[name] = process.env[name];
    }
    env.PATH = "/usr/bin:/bin";

    return new Promise((resolve, reject) => {
        const child = spawn(application.command, application.args, {
            detached: true, stdio: "ignore", shell: false, env
        });
        child.on("error", reject);
        child.once("spawn", () => {
            child.unref();
            resolve();
        });
    });
}

export function createOpenApplicationTool(start: (app: Application) => Promise<void> = launch): Tool {
    return {
        name: "open_application",
        aliases: ["abrir", "abra", "open"],
        risk: "confirmation",
        description: "Solicita a abertura de um aplicativo permitido.",
        schema: {
            type: "function",
            function: {
                name: "open_application",
                description: "Abre um aplicativo permitido após confirmação humana.",
                parameters: {
                    type: "object",
                    properties: { appName: { type: "string", maxLength: 24, enum: [...applications.keys()] } },
                    required: ["appName"]
                }
            }
        },
        match(input) {
            return commandPrefix.test(input);
        },
        prepare(input) {
            const appName = input.replace(commandPrefix, "").trim();
            return appName ? { appName } : undefined;
        },
        inputPrompt: "D.A.I.S.Y > Qual aplicativo deseja abrir? Digite cancelar para desistir.",
        async execute(input) {
            const appName = input.appName;
            const app = Object.hasOwn(input, "appName") && typeof appName === "string"
                ? applications.get(appName) : undefined;
            if (!app) throw new Error("Aplicativo fora da lista permitida.");
            await start(app);
            return { output: `D.A.I.S.Y > Processo de abertura de ${appName} iniciado. A janela ainda não foi verificada.` };
        }
    };
}

export const openApplicationTool = createOpenApplicationTool();

import { once } from "node:events";
import { boundedLines } from "./cli/boundedLines";

import { processTurn } from "./cli/processTurn";
import { ToolSession } from "./cli/toolSession";
import { SecurityManager } from "./security/securityManager";
import { ToolManager } from "./core/toolManager";

import { systemInfoTool } from "./tools/systemInfo";
import { memoryInfoTool } from "./tools/memoryInfo";
import { greetingTool } from "./tools/greeting";
import { aboutTool } from "./tools/about";
import { exitTool } from "./tools/exit";
import { createHelpTool } from "./tools/help";
import { openApplicationTool } from "./tools/openApplication";

import { createOllamaChat } from "./ai/ollamaClient";
import { runRouterAgent } from "./ai/agents/routerAgent";

if (process.getuid?.() === 0 || process.geteuid?.() === 0) {
    console.error("D.A.I.S.Y > Execute com um usuário sem privilégios de root.");
    process.exit(1);
}

const assistantName: string = "D.A.I.S.Y.";

console.log(`\n${assistantName}`);
console.log("Dynamic Autonomous Intelligence System for You\n");


const toolManager = new ToolManager();


// Registra as ferramentas
toolManager.register(systemInfoTool);
toolManager.register(memoryInfoTool);
toolManager.register(greetingTool);
toolManager.register(aboutTool);
toolManager.register(exitTool);
toolManager.register(openApplicationTool);

// Help por último
toolManager.register(
    createHelpTool(toolManager)
);


toolManager.seal();
const shutdown = new AbortController();
const session = new ToolSession(
    toolManager, new SecurityManager(name => toolManager.getByName(name)),
    process.stdin.isTTY === true && process.stdout.isTTY === true
);
function close(): void {
    session.close();
    shutdown.abort();
    process.stdin.destroy();
}
process.once("SIGINT", close);

const turnDependencies = {
    session,
    tools: toolManager,
    route: (input: string, tools: ReturnType<ToolManager["listModelSchemas"]>) =>
        runRouterAgent(input, tools, shutdown.signal),
    chat: createOllamaChat(undefined, shutdown.signal)
};

async function write(text: string): Promise<void> {
    if (!process.stdout.write(text)) {
        await once(process.stdout, "drain", { signal: shutdown.signal });
    }
}

async function startAssistant(): Promise<void> {
    try {
        await write("Você > ");
        for await (const message of boundedLines(process.stdin)) {
            if (shutdown.signal.aborted) break;
            try {
                if (message === null) {
                    await session.local("cancelar");
                    await write("D.A.I.S.Y > Entrada inválida ou muito longa. Solicitação descartada.\n");
                } else {
                    const result = await processTurn(message, turnDependencies);
                    if (shutdown.signal.aborted) break;
                    await write(result.output + "\n");
                    if (result.shouldExit) break;
                }
            } catch {
                if (shutdown.signal.aborted) break;
                await session.local("cancelar");
                await write("D.A.I.S.Y > Não foi possível processar este turno.\n");
            }
            await write("Você > ");
        }
    } catch {
        if (!shutdown.signal.aborted) console.error("D.A.I.S.Y > Falha de leitura.");
    } finally {
        close();
    }
}

void startAssistant();

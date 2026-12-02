import * as readline from "node:readline";

import { processTurn } from "./cli/processTurn";
import { ToolManager } from "./core/toolManager";

import { systemInfoTool } from "./tools/systemInfo";
import { memoryInfoTool } from "./tools/memoryInfo";
import { greetingTool } from "./tools/greeting";
import { aboutTool } from "./tools/about";
import { exitTool } from "./tools/exit";
import { createHelpTool } from "./tools/help";
import { openApplicationTool } from "./tools/openApplication";

import { chatWithOllama } from "./ai/ollamaClient";
import { runRouterAgent } from "./ai/agents/routerAgent";

const assistantName: string = "D.A.I.S.Y.";

console.log(`\n${assistantName}`);
console.log("Dynamic Autonomous Intelligence System for You\n");


const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});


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


const turnDependencies = {
    tools: toolManager,
    route: runRouterAgent,
    chat: chatWithOllama
};

function startAssistant(): void {
    rl.question("Você > ", async (message) => {
        try {
            const result = await processTurn(message, turnDependencies);
            console.log(result.output);
            if (result.shouldExit) {
                rl.close();
                return;
            }
        } catch (error) {
            console.error("D.A.I.S.Y > Não foi possível processar este turno.", error);
        }

        startAssistant();
    });
}

startAssistant();

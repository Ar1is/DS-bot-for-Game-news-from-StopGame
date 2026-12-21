import { Client, Events, GatewayIntentBits } from "discord.js";
import "./deploy-commands.js";
import {
  startSendNewsScript,
  stopSendNewsScript,
  startGazetaParseScript,
  stopGazetaParseScript,
  startChatParseScript,
  stopChatParseScript,
  allStartScript,
  allStopScript,
} from "./commands/commandsHandler.js";

const timers = new Map(); //переменная для запуска и остановки setInterval()

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

client.once(Events.ClientReady, () => {
  console.log("Бот успешно запустился.");
});

client.on(Events.InteractionCreate, async (interaction) => {
  try {
    if (!interaction.isChatInputCommand()) return;

    switch (interaction.commandName) {
      case "start":
        {
          await startSendNewsScript(interaction, timers);
        }
        break;
      case "stop": {
        await stopSendNewsScript(interaction, timers);
        break;
      }

      case "gazetastart": {
        await startGazetaParseScript(interaction, timers);
        break;
      }
      case "gazetastop": {
        await stopGazetaParseScript(interaction, timers);
        break;
      }

      case "parselogsstart": {
        await startChatParseScript(interaction, timers);
        break;
      }

      case "parselogsstop": {
        await stopChatParseScript(interaction, timers);
        break;
      }
      case "allstart": {
        allStartScript(interaction, timers);
        break;
      }

      case "allstop": {
        allStopScript(interaction, timers);
        break;
      }
    }
  } catch (error) {
    console.log("произошла глобальная ошибка в client.on");
    console.error(error);
  }
});

try {
  await client.login(process.env.BOT_TOKEN);
} catch (error) {
  console.error("КРИТИЧЕСКАЯ ОШИБКА: Бот не смог запуститься!");
  console.error("Возможно, указан неверный BOT_TOKEN или нет интернета.");
  console.error(error.message);
}

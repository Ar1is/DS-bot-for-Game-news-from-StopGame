import { REST, Routes } from "discord.js";

const commands = [
  {
    name: "stop",
    description: "stop bot message",
  },

  {
    name: "start",
    description: "start bot message",
  },

  {
    name: "gazetastart",
    description: "Команда рассылающая новость о новой газете",
  },
  {
    name: "gazetastop",
    description: "Команда отключающая рассылку о новой газете",
  },

  {
    name: "parselogsstart",
    description: "Команда собирающая логи с игрового канала",
  },

  {
    name: "parselogsstop",
    description: "Команда выключающая сбор логов с игрового канала",
  },
  {
    name: "allstart",
    description: "Команда включающая все команды",
  },

  {
    name: "allstop",
    description: "Команда выключающая все команды",
  },
];

const rest = new REST({ version: "10" }).setToken(process.env.BOT_TOKEN);

try {
  console.log("Started refreshing application (/) commands.");

  await rest.put(Routes.applicationCommands(process.env.CLIENT_ID), {
    body: commands,
  });

  console.log("Successfully reloaded application (/) commands.");
} catch (error) {
  console.error(error);
}

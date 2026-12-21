import { MessageFlags, AttachmentBuilder } from "discord.js";
import cron from "node-cron";
import { sendNews } from "./commandsScript/stopgamenews.js";
import { gazetaParse } from "./commandsScript/gazetaparse.js";
import { chatParse } from "./commandsScript/parsegamechat.js";

// --- НОВОСТИ ---
export async function startSendNewsScript(interaction, timers) {
  const channel = interaction.client.channels.cache.get(process.env.CHANNEL_ID);

  if (!channel) {
    console.log("Канал с указанным айди не найден в кеше бота!");
    return await interaction.reply({
      content: "Ошибка: не удалось найти новостной канал. Проверь CHANNEL_ID",
      flags: MessageFlags.Ephemeral,
    });
  }

  if (timers.has("news")) {
    return await interaction.reply({
      content: "Новости уже активны, их не нужно запускать повторно.",
      flags: MessageFlags.Ephemeral,
    });
  }

  await interaction.reply({
    content: "Бот начал рассылать новости.",
    flags: MessageFlags.Ephemeral,
  });

  await sendNews(channel);

  const newsInternal = setInterval(async () => {
    try {
      console.log(
        `[${new Date().toLocaleTimeString("ru-RU")}] Проверяю сайт на наличие новостей...`,
      );
      await sendNews(channel);
    } catch (error) {
      if (error.response) {
        console.log(
          `[Ошибка сайта] Код ответа: ${error.response.status}. Возможно, сработал анти-DDoS!`,
        );
      } else {
        console.log("Ошибка при периодической отправке новостей:", error);
        console.error(error.stack);
      }
    }
  }, 900000);

  timers.set("news", newsInternal);
}

export async function stopSendNewsScript(interaction, timers) {
  if (timers.has("news")) {
    await interaction.reply({
      content: "Бот перестал рассылать новости.",
      flags: MessageFlags.Ephemeral,
    });
    clearInterval(timers.get("news"));
    timers.delete("news");
  } else {
    await interaction.reply({
      content: "Новости уже остановлены, их не нужно останавливать повторно.",
      flags: MessageFlags.Ephemeral,
    });
  }
}

// --- ГАЗЕТА ---
export async function startGazetaParseScript(interaction, timers) {
  const gazetaChannel = interaction.client.channels.cache.get(
    process.env.CHANNEL_GAZETA_ID,
  );

  if (!gazetaChannel) {
    console.log("Канал с указанным айди не найден в кеше бота!");
    return await interaction.reply({
      content:
        "Ошибка: не удалось найти канал газеты. Проверь CHANNEL_GAZETA_ID",
      flags: MessageFlags.Ephemeral,
    });
  }

  if (timers.has("gazeta")) {
    return await interaction.reply({
      content: "Газета уже активна, её не нужно запускать повторно.",
      flags: MessageFlags.Ephemeral,
    });
  }

  await interaction.reply({
    content: "Бот начал выводить оповещение газеты.",
    flags: MessageFlags.Ephemeral,
  });

  await gazetaParse(gazetaChannel);

  const gazetaInternal = setInterval(async () => {
    try {
      console.log(
        `[${new Date().toLocaleTimeString("ru-RU")}] Проверяю парсинг на работоспособность отправки газеты`,
      );
      await gazetaParse(gazetaChannel);
    } catch (error) {
      console.log("Ошибка при периодической отправке оповещения газеты:");
      console.error(error);
    }
  }, 300000);

  timers.set("gazeta", gazetaInternal);
}

export async function stopGazetaParseScript(interaction, timers) {
  if (timers.has("gazeta")) {
    await interaction.reply({
      content: "Бот перестал рассылать газеты.",
      flags: MessageFlags.Ephemeral,
    });
    clearInterval(timers.get("gazeta"));
    timers.delete("gazeta");
  } else {
    await interaction.reply({
      content:
        "Отправка газеты уже остановлена, её не нужно останавливать повторно.",
      flags: MessageFlags.Ephemeral,
    });
  }
}

// --- ЛОГИ ЧАТА ---
export async function startChatParseScript(interaction, timers) {
  if (timers.has("logsChat")) {
    return await interaction.reply({
      content: "Сбор логов уже активен, его не нужно запускать повторно.",
      flags: MessageFlags.Ephemeral,
    });
  }

  const logsSendChannel = interaction.client.channels.cache.get(
    process.env.SENDING_DATA_CHANNEL_ID,
  );
  const chatGameChannel = interaction.client.channels.cache.get(
    process.env.GAMECHAT_CHANNEL_ID,
  );

  if (!chatGameChannel || !logsSendChannel) {
    console.log("Канал с указанным айди не найден в кеше бота!");
    return await interaction.reply({
      content:
        "Ошибка: не удалось найти канал. Проверь GAMECHAT_CHANNEL_ID и SENDING_DATA_CHANNEL_ID",
      flags: MessageFlags.Ephemeral,
    });
  }

  await interaction.reply({
    content: "Бот начал парсить и выводить логи.",
    flags: MessageFlags.Ephemeral,
  });

  const parseInternal = cron.schedule(
    "59 23 * * *",
    async () => {
      try {
        const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
        const messages = await chatParse(chatGameChannel, oneDayAgo);

        if (!messages.length) return;

        const convertToText = messages
          .reverse()
          .map((msg) => `[${msg.date}]\n ${msg.author}: ${msg.text} `)
          .join("\n");

        const today = new Date().toISOString().split("T")[0];

        const file = new AttachmentBuilder(
          Buffer.from(convertToText, "utf-8"),
          {
            name: `data-GameChat-${today}.txt`,
          },
        );

        await logsSendChannel.send({ files: [file] });

        console.log(
          `[${new Date().toLocaleTimeString("ru-RU")}] Бот запарсил данные`,
        );
      } catch (error) {
        console.log("Что-то пошло не так при парсинге/отправке:");
        console.error(error);
      }
    },
    {
      timezone: "Europe/Moscow",
    },
  );

  timers.set("logsChat", parseInternal);
}

export async function stopChatParseScript(interaction, timers) {
  const task = timers.get("logsChat");

  if (!task) {
    return await interaction.reply({
      content: "Сбор логов сейчас не запущен.",
      flags: MessageFlags.Ephemeral,
    });
  }

  task.stop();
  timers.delete("logsChat");

  await interaction.reply({
    content: "Сбор логов остановлен.",
    flags: MessageFlags.Ephemeral,
  });
}

export async function allStartScript(interaction, timers) {
  await startChatParseScript(interaction, timers);
  await startGazetaParseScript(interaction, timers);
  await startChatParseScript(interaction, timers);
}

export async function allStopScript(interaction, timers) {
  await stopChatParseScript(interaction, timers);
  await stopGazetaParseScript(interaction, timers);
  await stopChatParseScript(interaction, timers);
}

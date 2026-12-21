import { MessageFlags, AttachmentBuilder } from "discord.js";
import cron from "node-cron";
import { sendNews } from "./commandsScript/stopgamenews.js";
import { gazetaParse } from "./commandsScript/gazetaparse.js";
import { chatParse } from "./commandsScript/parsegamechat.js";

// --- НОВОСТИ ---
export async function startSendNewsScript(interaction, timers, silent = false) {
  const channel = interaction.client.channels.cache.get(process.env.CHANNEL_ID);

  if (!channel) {
    console.log("Канал с указанным айди не найден в кеше бота!");
    if (!silent) {
      await interaction.reply({
        content: "Ошибка: не удалось найти новостной канал. Проверь CHANNEL_ID",
        flags: MessageFlags.Ephemeral,
      });
    }
    return "❌ Новости: не найден канал (проверь CHANNEL_ID)";
  }

  if (timers.has("news")) {
    if (!silent) {
      await interaction.reply({
        content: "Новости уже активны, их не нужно запускать повторно.",
        flags: MessageFlags.Ephemeral,
      });
    }
    return "⚠️ Новости: уже запущены";
  }

  if (!silent) {
    await interaction.reply({
      content: "Бот начал рассылать новости.",
      flags: MessageFlags.Ephemeral,
    });
  }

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
  return "✅ Новости: запущены";
}

export async function stopSendNewsScript(interaction, timers, silent = false) {
  if (timers.has("news")) {
    clearInterval(timers.get("news"));
    timers.delete("news");
    if (!silent) {
      await interaction.reply({
        content: "Бот перестал рассылать новости.",
        flags: MessageFlags.Ephemeral,
      });
    }
    return "✅ Новости: остановлены";
  } else {
    if (!silent) {
      await interaction.reply({
        content: "Новости уже остановлены, их не нужно останавливать повторно.",
        flags: MessageFlags.Ephemeral,
      });
    }
    return "⚠️ Новости: уже были остановлены";
  }
}

// --- ГАЗЕТА ---
export async function startGazetaParseScript(
  interaction,
  timers,
  silent = false,
) {
  const gazetaChannel = interaction.client.channels.cache.get(
    process.env.CHANNEL_GAZETA_ID,
  );

  if (!gazetaChannel) {
    console.log("Канал с указанным айди не найден в кеше бота!");
    if (!silent) {
      await interaction.reply({
        content:
          "Ошибка: не удалось найти канал газеты. Проверь CHANNEL_GAZETA_ID",
        flags: MessageFlags.Ephemeral,
      });
    }
    return "❌ Газета: не найден канал (проверь CHANNEL_GAZETA_ID)";
  }

  if (timers.has("gazeta")) {
    if (!silent) {
      await interaction.reply({
        content: "Газета уже активна, её не нужно запускать повторно.",
        flags: MessageFlags.Ephemeral,
      });
    }
    return "⚠️ Газета: уже запущена";
  }

  if (!silent) {
    await interaction.reply({
      content: "Бот начал выводить оповещение газеты.",
      flags: MessageFlags.Ephemeral,
    });
  }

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
  return "✅ Газета: запущена";
}

export async function stopGazetaParseScript(
  interaction,
  timers,
  silent = false,
) {
  if (timers.has("gazeta")) {
    clearInterval(timers.get("gazeta"));
    timers.delete("gazeta");
    if (!silent) {
      await interaction.reply({
        content: "Бот перестал рассылать газеты.",
        flags: MessageFlags.Ephemeral,
      });
    }
    return "✅ Газета: остановлена";
  } else {
    if (!silent) {
      await interaction.reply({
        content:
          "Отправка газеты уже остановлена, её не нужно останавливать повторно.",
        flags: MessageFlags.Ephemeral,
      });
    }
    return "⚠️ Газета: уже была остановлена";
  }
}

// --- ЛОГИ ЧАТА ---
export async function startChatParseScript(
  interaction,
  timers,
  silent = false,
) {
  if (timers.has("logsChat")) {
    if (!silent) {
      await interaction.reply({
        content: "Сбор логов уже активен, его не нужно запускать повторно.",
        flags: MessageFlags.Ephemeral,
      });
    }
    return "⚠️ Логи чата: уже запущены";
  }

  const logsSendChannel = interaction.client.channels.cache.get(
    process.env.SENDING_DATA_CHANNEL_ID,
  );
  const chatGameChannel = interaction.client.channels.cache.get(
    process.env.GAMECHAT_CHANNEL_ID,
  );

  if (!chatGameChannel || !logsSendChannel) {
    console.log("Канал с указанным айди не найден в кеше бота!");
    if (!silent) {
      await interaction.reply({
        content:
          "Ошибка: не удалось найти канал. Проверь GAMECHAT_CHANNEL_ID и SENDING_DATA_CHANNEL_ID",
        flags: MessageFlags.Ephemeral,
      });
    }
    return "❌ Логи чата: не найден один из каналов";
  }

  if (!silent) {
    await interaction.reply({
      content: "Бот начал парсить и выводить логи.",
      flags: MessageFlags.Ephemeral,
    });
  }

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
  return "✅ Логи чата: запущены";
}

export async function stopChatParseScript(interaction, timers, silent = false) {
  const task = timers.get("logsChat");

  if (!task) {
    if (!silent) {
      await interaction.reply({
        content: "Сбор логов сейчас не запущен.",
        flags: MessageFlags.Ephemeral,
      });
    }
    return "⚠️ Логи чата: уже были остановлены";
  }

  task.stop();
  timers.delete("logsChat");

  if (!silent) {
    await interaction.reply({
      content: "Сбор логов остановлен.",
      flags: MessageFlags.Ephemeral,
    });
  }
  return "✅ Логи чата: остановлены";
}

export async function allStartScript(interaction, timers) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const newsStatus = await startChatParseScript(interaction, timers, true);
  const gazetaStatus = await startGazetaParseScript(interaction, timers, true);
  const logsStatus = await startChatParseScript(interaction, timers, true);

  await interaction.editReply({
    content: `**Результат общего запуска:**\n${newsStatus}\n${gazetaStatus}\n${logsStatus}`,
  });
}

export async function allStopScript(interaction, timers) {
  const newsStatus = await stopChatParseScript(interaction, timers, true);
  const gazetaStatus = await stopGazetaParseScript(interaction, timers, true);
  const logsStatus = await stopChatParseScript(interaction, timers, true);

  await interaction.reply({
    content: `**Результат общей остановки:**\n${newsStatus}\n${gazetaStatus}\n${logsStatus}`,
    flags: MessageFlags.Ephemeral,
  });
}

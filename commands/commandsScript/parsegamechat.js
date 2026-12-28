export async function chatParse(channel, time) {
  const dailyMessagesLogs = [];
  let lastId = undefined;
  while (true) {
    const options = { limit: 100 };

    if (lastId) {
      options.before = lastId;
    }
    const messages = await channel.messages.fetch(options);
    if (messages.size === 0) break;

    for (const message of messages.values()) {
      if (message.createdTimestamp < time) {
        return dailyMessagesLogs;
      }

      if (message.content.includes("Мир сохранен")) continue;

      dailyMessagesLogs.push({
        id: message.id,
        date: message.createdAt.toLocaleString("ru-RU", {
          timeZone: "Europe/Moscow",
        }),
        author: message.author.username,
        text: message.content.replace(/\*\*/g, ""),
      });
    }
    lastId = messages.last().id;
  }
  return dailyMessagesLogs;
}

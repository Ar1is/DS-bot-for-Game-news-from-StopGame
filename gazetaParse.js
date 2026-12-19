import { EmbedBuilder } from "discord.js";
import axios from "axios";
import Papa from "papaparse";
import dns from "node:dns";
import http from "node:http";
import https from "node:https";

try {
  const dnsResolver = new dns.Resolver();
  dnsResolver.setServers(["8.8.8.8", "1.1.1.1"]);

  const customLookUp = (hostname, options, callback) => {
    dnsResolver.resolve4(hostname, (err, addresses) => {
      if (err) return callback(err);
      callback(null, addresses[0], 4);
    });
  };

  axios.defaults.httpAgent = new http.Agent({ lookup: customLookUp });
  axios.defaults.httpsAgent = new https.Agent({ lookup: customLookUp });
} catch (error) {
  console.log("Ошибка при поиске сайта (проблема DNS)");
  console.error(error);
}

const embed2 = new EmbedBuilder();
let nowDataGazeta = null;
export async function GazetaParse(channel) {
  try {
    const url =
      "https://docs.google.com/spreadsheets/d/e/2PACX-1vSn6qDjTQ3PiObOmzzxC-MRi69filLtXK8Ks_oXprKGIipoOrA_CxJrrfzEP64V2IibtkO1A-3raOwg/pub?output=csv";

    const response = await axios.get(url);

    const result = Papa.parse(response.data, {
      header: true,
      skipEmptyLines: true,
    });

    if (nowDataGazeta === null) {
      nowDataGazeta = result.data.length;
      return;
    }

    if (nowDataGazeta === result.data.length) {
      return;
    }

    if (result.data.length > nowDataGazeta) {
      nowDataGazeta = result.data.length;
      embed2
        .setColor("#630b0b")
        .setTitle("📰 НОВЫЙ ВЫПУСК УЖЕ ВЫШЕЛ!")
        .setURL("https://gazeta.fun/") // Делает заголовок кликабельной ссылкой
        .setDescription(
          [
            "Уважаемые <@&957507659517526067>!\n\n" +
              "> 📖 **Свежий** выпуск газеты **«БУДНИ ВИКИНГОВ»** уже ждёт своих читателей!\n" +
              "> ⚔️ Узнайте, какие события произошли на землях **PARADOX**, чем занимались другие **Викинги** и какие **истории** попали на **страницы нашей газеты.**\n\n" +
              "🌐 **[ЧИТАТЬ НОВЫЙ ВЫПУСК](https://gazeta.fun/)**\n\n" +
              "<:paradox:988117337876082708> **Не пропускайте новости и истории нашего мира. Приятного чтения, Викинги!** 🔥",
          ].join("\n"),
        );

      await channel.send({
        content: `<@&957507659517526067>`,
        embeds: [embed2],
      });
    } else {
      nowDataGazeta = result.data.length;
    }
  } catch (error) {
    console.log("Ошибка при запуске функции gazetaNews");
    console.error(error);
  }
}

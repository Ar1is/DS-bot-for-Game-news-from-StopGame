import { EmbedBuilder } from "discord.js";
import axios from "axios";
import * as cheerio from "cheerio";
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

let lastStorageID = null; // переменная для хранения последнего id карточки новости

export async function SendNews(channel) {
  try {
    const embed = new EmbedBuilder();
    const response = await axios.get("https://stopgame.ru/news", {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      },
    });

    const $ = cheerio.load(response.data);

    const latestNewsCard = $("#w0 [data-key]").first(); //заходим в тег чтобы парсить первый data-key
    const newNewsID = latestNewsCard.attr("data-key");
    if (newNewsID === lastStorageID) {
      return;
    } // Получаем айди(id) новости

    lastStorageID = newNewsID;
    const newNewsText = latestNewsCard.find("a").eq(1).text(); //Получаем текст новости

    let getPicture = latestNewsCard.find("img").attr("src");
    if (getPicture) {
      getPicture = getPicture.replace(/\/c\d+x\d+\/[^/]+\//, "/");
    }

    let getURL = latestNewsCard.find("a").eq(0).attr("href");
    if (getURL && getURL.startsWith("/"))
      getURL = `https://stopgame.ru${getURL}`;

    const response2 = await axios.get(getURL);

    const $2 = cheerio.load(response2.data);

    const firstLine = $2("#material_content");

    const getLine = firstLine.find("p").first().text().trim();

    if (!newNewsID || !newNewsText) return;

    const thumbnail =
      "https://cdn.discordapp.com/avatars/1564257059468218499/f37c0e40fc6ba646c5e252927f5ce157.webp?size=1024";

    if (newNewsText) {
      embed
        .setTitle(newNewsText)
        .setThumbnail(thumbnail)
        .setDescription(getLine)
        .setImage(getPicture)
        .setURL(getURL)
        .setColor("#990003");
      await channel.send({ embeds: [embed] });
    }
  } catch (error) {
    console.log("произошла ошибка заргузки сайта");
    console.error(error.stack);
  }
}

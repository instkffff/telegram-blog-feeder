import { fetch } from './lib/fetch.js'
import { sendList } from './lib/send.js'

import { Telegraf } from "telegraf";
import dotenv from 'dotenv';

import { setSend } from './sqlite/insert.js'
import { getTelegramUrl } from './lib/url.js'

dotenv.config({ path: './config.env' });


const bot = new Telegraf(process.env.BOT_TOKEN);

const channelId = process.env.CHANNEL_ID;

const markdown = (TITLE, URL, TIME) => {
  return `
*${TITLE}*
*${TIME}*}
[Article Link](${URL})
`;
};

async function sendArticle(unsend) {
    for (let i = 0; i < unsend.length; i++) {
        const article = unsend[i]
        await bot.telegram.sendMessage(process.env.CHANNEL_ID, markdown(article));

        const TITLE = article.TITLE;

        const URL = getTelegramUrl(article.URL);

        const TIME = article.TIME;

        const message = markdown(TITLE, URL, TIME);

        try {
        await bot.telegram.sendMessage(channelId, message, { parse_mode: 'Markdown' });

        console.log(`Sent article: ${article.TITLE}`);

        setSend(article.ID);
        } catch (error) {
            console.error(`Error sending article: ${article.title}`, error);
        }

        await new Promise(resolve => setTimeout(resolve, 5000));
    }
}

let statUnsend = sendList()

sendArticle(statUnsend)

setInterval(() => {
    fetch()
}, 3600000)

setInterval(() => {
    let unsend = sendList()
    sendArticle(unsend)
}, 3600000)

import Crawler from "crawler";

import { insert } from '../sqlite/insert.js'

const baseUrl = 'https://b.cornradio.org/'

const archivesUrl = baseUrl + 'archives/'

/* const UrlPath = ['article', 'a']

const publishTimePath = ['article', 'a', '.article-details', '.article-time', 'time']

const titlePath = ['article', 'a', '.article-details', 'h2'] */



const c = new Crawler({
    maxConnections: 10,
    callback: (error, res, done) => {
        if (error) {
            console.log(error);
        } else {
            const $ = res.$;

            const length = $("article a").length;

            console.log(length);

            /* const url = $("article a")[208]['attribs']['href']

            console.log(url);

            const title = $("article a")[208]['children'][0]['children'][0]['children'][0]['data']

            console.log(title);

            const time = $("article a")[208]['children'][0]['children'][1]['children'][0]['children'][0]['data']

            console.log(time); */

            for (let i = length - 1; i > 0; i--) {
                const url = $("article a")[i]['attribs']['href']
                const title = $("article a")[i]['children'][0]['children'][0]['children'][0]['data']
                const time = $("article a")[i]['children'][0]['children'][1]['children'][0]['children'][0]['data']
                insert({TIME: time, TITLE: title, URL: url, SEND: 0})
            }
        }
        done();
    },
});

c.add(archivesUrl);

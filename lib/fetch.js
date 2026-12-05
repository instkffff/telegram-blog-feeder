import Crawler from "crawler";

import { insert } from '../sqlite/insert.js'

import { getIDList } from '../sqlite/read.js'

const baseUrl = 'https://b.cornradio.org/'

const archivesUrl = baseUrl + 'archives/'

const c = new Crawler({
    maxConnections: 10,
    callback: (error, res, done) => {
        if (error) {
            console.log(error);
        } else {
            const $ = res.$;

            const Length = $("article a").length;

            console.log(Length);

            const IDCount = getIDList().length

            console.log(IDCount);

            if (Length > IDCount) {

                let length = Length - IDCount

                fetchArticles($, length)
            } else {
                console.log('No new articles')
            }
        }
        done();
    },
});

function fetchArticles($, length) {
    for (let i = length - 1; i > 0; i--) {
        const url = $("article a")[i]['attribs']['href']
        const title = $("article a")[i]['children'][0]['children'][0]['children'][0]['data']
        const time = $("article a")[i]['children'][0]['children'][1]['children'][0]['children'][0]['data']
        insert({ TIME: time, TITLE: title, URL: url, SEND: 0 })
    }
}

function fetch() {
    c.add(archivesUrl);
}

export { fetch }
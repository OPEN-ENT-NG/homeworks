import { cleanJSON, moment, notify, Rights, Shareable } from 'entcore';
import { Selectable } from 'entcore-toolkit';
import { Day, Entry, SchemaValidDay, SchemaValidEntry } from './homework';
import { NotebookCollection } from './notebookCollection';
import http from 'axios';

const API_PATH: string = "/homeworks";

export class Notebook implements Shareable, Selectable  {

    trashed: number;
    _id: number;
    title: string;
    thumbnail: string;
    selected: boolean;
    shared: boolean;
    owner: {
        userId: string,
        displayName: string
    };
    rights: Rights<Notebook>;
    data: Day[];

	constructor(){
        this.rights = new Rights<Notebook>(this);
        this.data = [];
    }

    findDay(date: string){
        return this.data.find(
			d => moment(d.date).startOf('day').diff(moment(date).startOf('day')) === 0
		);
    }

    addDay(date: string){
        const day = {
			date: moment(date).format("YYYY-MM-DD"),
			entries: [{
				title:"",
				value:""
			}]
		};
        this.data.push(day);
        return day;
    }

    get myRights(){
        return this.rights.myRights;
    }

    set myRights(notebook) {
        this.rights.fromBehaviours();
    }

	async delete(){
        await http.delete (API_PATH + '/' + this._id);
        notify.info('homeworks.notify.deleted');
    }

	async trash(){
        this.trashed = 1;
        await http.put	(API_PATH + '/' + this._id + '/trash');
        notify.info('homeworks.notify.trashed');
    }

    async deleteLine(day: Day, index: number){
        day.entries.splice(index, 1);
		await http.put("/homeworks/" + this._id + "/entries", cleanJSON(formatDay(day)));
    }

    async deleteEntry(day: Day, entry: Entry){
        day.entries = day.entries.filter(e=>e!==entry);
		await http.put("/homeworks/" + this._id + "/entries", cleanJSON(formatDay(day)));
    }

    async saveEntries(day: Day){
        await http.put("/homeworks/" + this._id + "/entries", cleanJSON(formatDay(day)));
    }

	async restore(){
        this.trashed = 0;
        await http.put (API_PATH + '/' + this._id + '/recover');
        notify.info('homeworks.notify.restored');
    }

    async save(){
        if(this._id){
            await this.update();
        }
        else{
            await this.create();
        }
    }

	async create(){
        await http.post(API_PATH, {
            "title": this.title,
            "thumbnail": (this.thumbnail === undefined ? "" : this.thumbnail)
        });
        NotebookCollection.unsync();
        notify.info('homeworks.notify.saved');
    }

	async update(){
        await http.put(API_PATH + '/' + this._id, {
            "title": this.title,
            "thumbnail": this.thumbnail
        });
        notify.info('homeworks.notify.modified');
    }

	async get(){
        let response: any = await http.get(API_PATH + "/get/" + this._id)
        this.data = new Array<Day>(); // Clear old data so it doesn't carry over to new notebooks
        for (const prop in response.data) {
            if (response.data.hasOwnProperty(prop)){
                this[prop] = response.data[prop]
            }
        }
        this.rights.fromBehaviours();
    }
}

function formatDay(day: Day): SchemaValidDay {
    return {
        date: day.date,
        entries: day.entries.map(formatEntry)
    };
}

function formatEntry(entry: Entry): SchemaValidEntry {
    return {title: entry.title, value: entry.value};
}
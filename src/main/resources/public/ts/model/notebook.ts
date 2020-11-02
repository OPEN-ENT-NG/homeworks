import { cleanJSON, moment, notify, Rights, Shareable } from 'entcore';
import { Selectable } from 'entcore-toolkit';
import { Day, Entry, SchemaValidDay, SchemaValidEntry, Repeat, SchemaValidRepeat } from './homework';
import { NotebookCollection } from './notebookCollection';
import http from 'axios';
import { repeat } from 'rxjs/operator/repeat';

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
    repeats: Repeat[];
    rights: Rights<Notebook>;
    data: Day[];
    modified: Object;

	constructor(){
        this.rights = new Rights<Notebook>(this);
        this.data = [];
        this.repeats = []
        this.modified = {$date: null};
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
                value:"",
                _id: Notebook.counter++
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
        this.modified["$date"] = new Date();
    }

    async saveRecurrencesEntries(days: Day[]){
        let data = {
            dates: days.map(day => formatDay(day))
        }
        await http.put("/homeworks/" + this._id + "/entries/recurrence", cleanJSON(data));
        this.modified["$date"] = new Date();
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
        this.modified["$date"] = new Date();
    }

	async create(){
        let data = {
            "title": this.title,
            "thumbnail": this.thumbnail
        }
        if (this.repeats) {
            data["repeats"] = this.repeats.map(repeat => cleanJSON(formatRepeat(repeat)));
        }
        await http.post(API_PATH, data);
        NotebookCollection.unsync();
        notify.info('homeworks.notify.saved');
    }

	async update(){
        let data = {
            "title": this.title,
            "thumbnail": this.thumbnail
        }
        if (this.repeats) {
            data["repeats"] = this.repeats.map(repeat => cleanJSON(formatRepeat(repeat)));
        }
        await http.put(API_PATH + '/' + this._id, data);
        notify.info('homeworks.notify.modified');
    }

    static counter = 1;

	async get(){
        let response: any = await http.get(API_PATH + "/get/" + this._id)
        this.data = new Array<Day>(); // Clear old data so it doesn't carry over to new notebooks
        for (const prop in response.data) {
            if (response.data.hasOwnProperty(prop)){
                this[prop] = response.data[prop]
            }
        }
        this.data.forEach(day => day.entries.forEach(entry => {
            entry._id = Notebook.counter++;
        }));
        this.repeats.forEach(repeat => {
            repeat._endDate = new Date(repeat.endDate);
        });
        this.rights.fromBehaviours();
    }

    createRecurrence(day: Day, entry: Entry) {
        if (entry.repeatId) {
            let repeat = this.repeats.find(repeat => repeat.id == entry.repeatId);
            if (repeat) {
                let itemdate = moment(day.date).startOf('day');
                let endDate = moment(repeat._endDate).startOf('day');
                let paceSize = repeat.pattern.paceSize;
                let addPace = function() {
                    switch(repeat.pattern.pace) {
                        case "day": itemdate.add(paceSize, 'days'); break;
                        case "week": itemdate.add(paceSize, 'weeks'); break;
                        case "month": itemdate.add(paceSize, 'months'); break;
                    }
                }
                addPace();
                while(itemdate.isBefore(endDate) || itemdate.isSame(endDate, 'date')) {
                    let newDate = itemdate.format('YYYY-MM-DD');
                    let index = this.data.findIndex(dataitem => dataitem.date == newDate);
                    let newEntry: Entry = {
                        title: entry.title,
                        value: entry.value,
                        repeatId: entry.repeatId,
                        _id: Notebook.counter++
                    };
                    if (index != -1) {
                        if (!this.data[index].entries) {
                            this.data[index].entries = [];
                        }
                        let entryIndex = this.data[index].entries.findIndex(itementry => itementry.repeatId && (itementry.repeatId == newEntry.repeatId));
                        if (entryIndex != -1) {
                            this.data[index].entries[entryIndex].title = entry.title;
                            this.data[index].entries[entryIndex].value = entry.value;
                        } else {
                            this.data[index].entries.push(newEntry);
                        }
                    } else {
                        this.data.push({
                            date: newDate,
                            entries: [newEntry]
                        })
                    }
                    addPace();
                }
            }
        }
    }

    deleteRecurrence(originalEntry: Entry) {
        if (originalEntry.repeatId) {
            this.data.forEach(day => {
                day.entries = day.entries.filter(entry => !entry.repeatId || (entry.repeatId != originalEntry.repeatId) || (entry._id == originalEntry._id));
            });
        }
    }
}


function formatDay(day: Day): SchemaValidDay {
    return {
        date: day.date,
        entries: day.entries.map(formatEntry)
    };
}

function formatEntry(entry: Entry): SchemaValidEntry {
    let res: SchemaValidEntry = {title: entry.title, value: entry.value};
    if (entry.repeatId) {
        res["repeatId"] = entry.repeatId;
    }
    return res;
}

function formatRepeat(repeat: Repeat): SchemaValidRepeat {
    return {
        id: repeat.id,
        endDate: repeat._endDate ? repeat._endDate.toISOString() : repeat.endDate,
        pattern: repeat.pattern
    }
}
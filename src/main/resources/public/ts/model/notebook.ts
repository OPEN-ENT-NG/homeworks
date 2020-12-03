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
                _id: uuid()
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
        let data = {
            date: day.date,
            entryid: entry._id
        }
        await http.put("/homeworks/" + this._id + "/entry/delete", cleanJSON(data));
        day.entries = day.entries.filter(e=>e!==entry);
        this.modified["$date"] = new Date();
    }

    async saveEntries(day: Day){
        await http.put("/homeworks/" + this._id + "/entries", cleanJSON(formatDay(day)));
        this.modified["$date"] = new Date();
        day.entries.forEach(entry => { entry.originalValue = entry.value; entry.originalTitle = entry.title; });
    }

    async saveEntry(day: Day, entry: Entry){
        let data = {
            date: day.date,
            title: entry.title,
            value: entry.value,
            entryid: entry._id
        }
        await http.put("/homeworks/" + this._id + "/entry", cleanJSON(data));
        this.modified["$date"] = new Date();
        entry.originalValue = entry.value;
        entry.originalTitle = entry.title;
    }

    async saveRecurrencesEntries(data: any[]){
        await http.put("/homeworks/" + this._id + "/entries/recurrence", cleanJSON({entries: data}));
        this.modified["$date"] = new Date();
    }

    async deleteRecurrencesEntries(data: any[]){
        await http.put("/homeworks/" + this._id + "/entries/recurrence/delete", cleanJSON({entries: data}));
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

	async get(){
        let response: any = await http.get(API_PATH + "/get/" + this._id)
        this.data = new Array<Day>(); // Clear old data so it doesn't carry over to new notebooks
        for (const prop in response.data) {
            if (response.data.hasOwnProperty(prop)){
                this[prop] = response.data[prop]
            }
        }
        this.data.forEach(day => day.entries.forEach(entry => {
            entry.originalValue = entry.value;
            entry.originalTitle = entry.title;
            entry.lightboxes = {}
        }));
        this.repeats.forEach(repeat => {
            repeat._endDate = new Date(repeat.endDate);
        });
        this.rights.fromBehaviours();
    }

    async createRecurrence(day: Day, entry: Entry) {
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
                let res = [];
                res.push({ date: itemdate.format('YYYY-MM-DD'), title: entry.title,
                    value: entry.value, entryid: entry._id, repeatid: entry.repeatId,
                });
                addPace();
                while(itemdate.isBefore(endDate) || itemdate.isSame(endDate, 'date')) {
                    let newDate = itemdate.format('YYYY-MM-DD');
                    let index = this.data.findIndex(dataitem => dataitem.date == newDate);
                    let newEntry: Entry = {
                        title: entry.title, value: entry.value, repeatId: entry.repeatId, _id: uuid(),
                        lightboxes: {}, originalValue: entry.value, originalTitle: entry.title
                    };
                    if (index != -1) {
                        if (!this.data[index].entries) {
                            this.data[index].entries = [];
                        }
                        let entryIndex = this.data[index].entries.findIndex(itementry => itementry.repeatId && (itementry.repeatId == newEntry.repeatId));
                        if (entryIndex != -1) {
                            this.data[index].entries[entryIndex].title = entry.title;
                            this.data[index].entries[entryIndex].value = entry.value;
                            res.push({ date: newDate, title: newEntry.title, value: newEntry.value,
                                entryid: this.data[index].entries[entryIndex]._id, repeatid: newEntry.repeatId,
                            });
                        } else {
                            this.data[index].entries.push(newEntry);
                            res.push({ date: newDate, title: newEntry.title, value: newEntry.value,
                                entryid: newEntry._id, repeatid: newEntry.repeatId,
                            });
                        }
                    } else {
                        this.data.push({ date: newDate, entries: [newEntry] })
                        res.push({ date: newDate, title: newEntry.title, value: newEntry.value,
                            entryid: newEntry._id, repeatid: newEntry.repeatId,
                        });
                    }
                    addPace();
                }
                await this.saveRecurrencesEntries(res);
            }
        }
    }

    async deleteRecurrence(originalEntry: Entry, onlyAfter: string, removeOriginal: boolean = false) {
        if (originalEntry.repeatId) {
            let res = [];
            let onlyAfterAsMoment = onlyAfter ? moment(onlyAfter).startOf('day') : null;
            this.data.forEach(day => {
                let dateAsMoment = moment(day.date).startOf('day');
                if (onlyAfterAsMoment != null && dateAsMoment.isBefore(onlyAfterAsMoment)) return;
                let index = day.entries.findIndex(entry => entry.repeatId && (entry.repeatId == originalEntry.repeatId)
                && (removeOriginal || (entry._id != originalEntry._id)));
                if (index != -1) {
                    let entry = day.entries.splice(index, 1)[0];
                    res.push({ date: day.date, entryid: entry._id, repeatid: entry.repeatId });
                }
            });
            await this.deleteRecurrencesEntries(res);
        }
    }

    async modifyRecurrence(modifiedEntry: Entry, onlyAfter: string) {
        if (modifiedEntry.repeatId) {
            let res = [];
            let onlyAfterAsMoment = onlyAfter ? moment(onlyAfter).startOf('day') : null;
            this.data.forEach(day => {
                let dateAsMoment = moment(day.date).startOf('day');
                if (onlyAfterAsMoment != null && dateAsMoment.isBefore(onlyAfterAsMoment)) return;
                let entry = day.entries.find(entry => entry.repeatId && (entry.repeatId == modifiedEntry.repeatId));
                if (entry) {
                    entry.title = modifiedEntry.title;
                    entry.value = modifiedEntry.value;
                    res.push({ date: day.date, title: entry.title, value: entry.value,
                        entryid: entry._id, repeatid: entry.repeatId,
                    });
                }
            });
            await this.saveRecurrencesEntries(res);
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
    let res: SchemaValidEntry = {title: entry.title, value: entry.value, _id: entry._id};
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

function uuid() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
        var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}
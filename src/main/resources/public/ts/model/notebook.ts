import { cleanJSON, moment, notify, Rights, Shareable } from 'entcore';
import { Selectable } from 'entcore-toolkit';
import { Day, Entry, SchemaValidDay, SchemaValidEntry, Repeat, SchemaValidRepeat, DayOfWeek } from './homework';
import { NotebookCollection } from './notebookCollection';
import http, { AxiosResponse } from 'axios';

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
                _id: uuid(),
                lightboxes: {}
            }]
        };
        this.data.push(day);
        return day;
    }

    getDay(date: Date): DayOfWeek {
        switch(date.getDay()) {
            case 0: return 'Su';
            case 1: return 'M';
            case 2: return 'Tu';
            case 3: return 'W';
            case 4: return 'Th';
            case 5: return 'F';
            case 6: return 'Sa';
        }
    }

    get myRights(){
        return this.rights.myRights;
    }

    set myRights(notebook) {
        this.rights.fromBehaviours();
    }

	delete(): Promise<AxiosResponse> {
        let promise = http.delete(API_PATH + '/' + this._id);
        promise.then(res => notify.info('homeworks.notify.deleted')).catch(errorHandler);
        return promise;
    }

	trash(): Promise<AxiosResponse> {
        this.trashed = 1;
        let promise = http.put(API_PATH + '/' + this._id + '/trash');
        promise.then(res => notify.info('homeworks.notify.trashed')).catch(errorHandler);
        return promise;
    }

    deleteEntry(day: Day, entry: Entry): Promise<AxiosResponse> {
        let data = {
            date: day.date,
            entryid: entry._id
        }
        let promise = http.put("/homeworks/" + this._id + "/entry/delete", cleanJSON(data));
        promise.then(res => {
            day.entries = day.entries.filter(e => e !== entry);
            this.modified["$date"] = new Date();
        }).catch(errorHandler);
        return promise;
    }

    saveEntry(day: Day, entry: Entry): Promise<AxiosResponse> {
        let data = {
            date: day.date,
            title: entry.title,
            value: entry.value,
            entryid: entry._id
        }
        if (entry.repeatId) data["repeatid"] = entry.repeatId;
        let promise = http.put("/homeworks/" + this._id + "/entry", cleanJSON(data));
        promise.then(res => {
            this.modified["$date"] = new Date();
            entry.originalValue = entry.value;
            entry.originalTitle = entry.title;
        }).catch(errorHandler);
        return promise;
    }

    saveRecurrencesEntries(data: any[]): Promise<AxiosResponse> {
        let promise = http.put("/homeworks/" + this._id + "/entries/recurrence", cleanJSON({entries: data}));
        promise.then(res => this.modified["$date"] = new Date()).catch(errorHandler);
        return promise;
    }

    deleteRecurrencesEntries(data: any[]): Promise<AxiosResponse> {
        let promise = http.put("/homeworks/" + this._id + "/entries/recurrence/delete", cleanJSON({entries: data}));
        promise.then(res => this.modified["$date"] = new Date()).catch(errorHandler);
        return promise;
    }

	restore(): Promise<AxiosResponse> {
        this.trashed = 0;
        let promise = http.put(API_PATH + '/' + this._id + '/recover');
        promise.then(res => notify.info('homeworks.notify.restored')).catch(errorHandler);
        return promise;
    }

    save(doNotify: boolean = true): Promise<AxiosResponse> {
        let promise;
        if (this._id) {
            promise = this.update(doNotify);
        }
        else {
            promise = this.create(doNotify);
        }
        promise.then(res => this.modified["$date"] = new Date()).catch(errorHandler);
        return promise;
    }

	create(doNotify: boolean = true): Promise<AxiosResponse>{
        let data = {
            "title": this.title,
            "thumbnail": this.thumbnail
        }
        if (this.repeats) {
            data["repeats"] = this.repeats.map(repeat => cleanJSON(formatRepeat(repeat)));
        }
        let promise = http.post(API_PATH, data);
        promise.then(res => {
            NotebookCollection.unsync();
            if (doNotify) notify.info('homeworks.notify.saved');
        });
        return promise;
    }

	update(doNotify: boolean = true): Promise<AxiosResponse> {
        let data = {
            "title": this.title,
            "thumbnail": this.thumbnail
        }
        if (this.repeats) {
            data["repeats"] = this.repeats.map(repeat => cleanJSON(formatRepeat(repeat)));
        }
        let promise = http.put(API_PATH + '/' + this._id, data);
        promise.then(res => {
            if (doNotify) notify.info('homeworks.notify.modified');
        });
        return promise;
    }

	get(): Promise<AxiosResponse> {
        let that = this;
        let promise = http.get(API_PATH + "/get/" + this._id);
        promise.then(response => {
            that.data = new Array<Day>(); // Clear old data so it doesn't carry over to new notebooks
            for (const prop in response.data) {
                if (response.data.hasOwnProperty(prop)){
                    that[prop] = response.data[prop]
                }
            }
            that.data.forEach(day => day.entries.forEach(entry => {
                entry.originalValue = entry.value;
                entry.originalTitle = entry.title;
                entry.lightboxes = {}
            }));
            that.repeats.forEach(repeat => {
                repeat._endDate = new Date(repeat.endDate);
            });
            that.rights.fromBehaviours();
        });
        return promise;
    }

    createRecurrence(day: Day, entry: Entry): Promise<AxiosResponse> {
        if (entry.repeatId) {
            let repeat = this.repeats.find(repeat => repeat.id == entry.repeatId);
            if (repeat) {
                let itemdate = moment(day.date).startOf('day');
                let endDate = moment(repeat._endDate).startOf('day');
                let addDay = function() {
                    itemdate.add(1, 'days');
                }
                let res = [];
                res.push({ date: itemdate.format('YYYY-MM-DD'), title: entry.title,
                    value: entry.value, entryid: entry._id, repeatid: entry.repeatId,
                });
                addDay();
                let cpt = 0;
                while(itemdate.isBefore(endDate) || itemdate.isSame(endDate, 'date')) {
                    cpt++;
                    if (repeat.pattern.days.indexOf(this.getDay(itemdate.toDate())) !== -1 &&
                        (repeat.pattern.paceSize !== 2 || (Math.floor(cpt/7) % 2) !== 1)) {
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
                    }
                    addDay();
                }
                return this.saveRecurrencesEntries(res);
            }
        }
    }

    deleteRecurrence(originalEntry: Entry, onlyAfter: string, removeOriginal: boolean = false): Promise<AxiosResponse> {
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
            return this.deleteRecurrencesEntries(res);
        }
    }

    modifyRecurrence(modifiedEntry: Entry, onlyAfter: string): Promise<AxiosResponse> {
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
            return this.saveRecurrencesEntries(res);
        }
    }
}

function errorHandler(err) {
    notify.error('homeworks.error');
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
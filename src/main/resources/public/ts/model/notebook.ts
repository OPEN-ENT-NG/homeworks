import { cleanJSON, moment, notify, Rights, Shareable } from 'entcore';
import { Selectable } from 'entcore-toolkit';
import { Day, Entry, SchemaValidDay, SchemaValidEntry, Repeat, SchemaValidRepeat, DayOfWeek } from './homework';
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
    repeats: Repeat[];
    rights: Rights<Notebook>;
    data: Day[];
    modified: Object;
    static _$q: any;
    get $q(){ return Notebook._$q; }

	constructor(){
        this.rights = new Rights<Notebook>(this);
        this.data = [];
        this.repeats = []
        this.modified = {$date: null};
    }

    findDay(date: string){
        return this.data.find(
			d => moment.utc(d.date).startOf('day').diff(moment.utc(date).startOf('day')) === 0
		);
    }

    addDay(date: string){
        const day = {
            date: moment(date).format("YYYY-MM-DD"),
            entries: [{
                title:"",
                value:"",
                _id: uuid(),
                lightboxes: {},
                originalTitle: "",
                originalValue: ""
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

	delete() {
        let deferred = this.$q.defer();
        let promise = http.delete(API_PATH + '/' + this._id);
        promise.then(res => {
            notify.info('homeworks.notify.deleted');
            deferred.resolve(true);
        }).catch(errorHandler(deferred));
        return deferred.promise ;
    }

	trash() {
        this.trashed = 1;
        let deferred = this.$q.defer();
        let promise = http.put(API_PATH + '/' + this._id + '/trash');
        promise.then(res => {
            notify.info('homeworks.notify.trashed');
            deferred.resolve(true);
        }).catch(errorHandler(deferred));
        return deferred.promise ;
    }

    deleteEntry(day: Day, entry: Entry) {
        let data = {
            date: day.date,
            entryid: entry._id
        }
        let deferred = this.$q.defer();
        let promise = http.put("/homeworks/" + this._id + "/entry/delete", cleanJSON(data));
        promise.then(res => {
            day.entries = day.entries.filter(e => e !== entry);
            this.modified["$date"] = new Date();
            deferred.resolve(true);
        }).catch(errorHandler(deferred));
        return deferred.promise ;
    }

    async updateEntryStatus( entry: Entry, finished:boolean){
        await http.put(`${API_PATH}/${this._id}/entry/status`, {
            finished,
            entryid: entry._id
        });
    }

    saveEntry(day: Day, entry: Entry) {
        let data = {
            date: day.date,
            title: entry.title,
            value: entry.value,
            entryid: entry._id,
        }
        if (entry.repeatId) data["repeatid"] = entry.repeatId;
        let deferred = this.$q.defer();
        let promise = http.put("/homeworks/" + this._id + "/entry", cleanJSON(data));
        promise.then(res => {
            this.modified["$date"] = new Date();
            entry.originalValue = entry.value;
            entry.originalTitle = entry.title;
            deferred.resolve(true);
        }).catch(errorHandler(deferred));
        return deferred.promise;
    }

    saveRecurrencesEntries(data: any[]) {
        let deferred = this.$q.defer();
        let promise = http.put("/homeworks/" + this._id + "/entries/recurrence", cleanJSON({entries: data}));
        promise.then(res => {
            this.modified["$date"] = new Date();
            deferred.resolve(true);
        }).catch(errorHandler(deferred));
        return deferred.promise ;
    }

    deleteRecurrencesEntries(data: any[]) {
        let deferred = this.$q.defer();
        let promise = http.put("/homeworks/" + this._id + "/entries/recurrence/delete", cleanJSON({entries: data}));
        promise.then(res => {
            this.modified["$date"] = new Date();
            deferred.resolve(true);
        }).catch(errorHandler(deferred));
        return deferred.promise ;
    }

	restore() {
        this.trashed = 0;
        let deferred = this.$q.defer();
        let promise = http.put(API_PATH + '/' + this._id + '/recover');
        promise.then(res => {
            notify.info('homeworks.notify.restored');
            deferred.resolve(true);
        }).catch(errorHandler(deferred));
        return deferred.promise ;
    }

    save(doNotify: boolean = true) {
        let deferred = this.$q.defer();
        let promise;
        if (this._id) {
            promise = this.update(doNotify);
        }
        else {
            promise = this.create(doNotify);
        }
        promise.then(res => {
            this.modified["$date"] = new Date();
            deferred.resolve(true);
        }).catch(errorHandler(deferred));
        return deferred.promise ;
    }

	create(doNotify: boolean = true){
        let data = {
            "title": this.title,
            "thumbnail": this.thumbnail
        }
        if (this.repeats) {
            data["repeats"] = this.repeats.map(repeat => cleanJSON(formatRepeat(repeat)));
        }
        let deferred = this.$q.defer();
        let promise = http.post(API_PATH, data);
        promise.then(res => {
            NotebookCollection.unsync();
            if (doNotify) notify.info('homeworks.notify.saved');
            deferred.resolve(true);
        });
        return deferred.promise ;
    }

	update(doNotify: boolean = true) {
        let data = {
            "title": this.title,
            "thumbnail": this.thumbnail
        }
        if (this.repeats) {
            data["repeats"] = this.repeats.map(repeat => cleanJSON(formatRepeat(repeat)));
        }
        let deferred = this.$q.defer();
        let promise = http.put(API_PATH + '/' + this._id, data);
        promise.then(res => {
            if (doNotify) notify.info('homeworks.notify.modified');
            deferred.resolve(true);
        });
        return deferred.promise ;
    }

	get() {
        let that = this;
        let deferred = this.$q.defer();
        let promiseStatus = http.get(`${API_PATH}/${this._id}/entry/status`);
        let promise = http.get(API_PATH + "/get/" + this._id);
        promise.then(async response => {
            const entries:Array<{entryId:string, finished:boolean}> = (await promiseStatus).data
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
                entry.finished = entries.filter(e => e.entryId===entry._id)[0]?.finished
            }));
            that.repeats.forEach(repeat => {
                repeat._endDate = new Date(repeat.endDate);
            });
            await that.rights.fromBehaviours();
            deferred.resolve(true);
        });
        return deferred.promise ;
    }

    createRecurrence(day: Day, entry: Entry) {
        return this.saveRecurrencesEntries(this.computeCreateRecurrence(day, entry));
    }

    computeCreateRecurrence(day: Day, entry: Entry) {
        let res = [];
        if (entry.repeatId) {
            let repeat = this.repeats.find(repeat => repeat.id == entry.repeatId);
            if (repeat) {
                let itemdate = moment(day.date).startOf('day');
                let endDate = moment(repeat._endDate).startOf('day');
                let addDay = function() {
                    itemdate.add(1, 'days');
                }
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
            }
        }
        return res;
    }

    deleteRecurrence(originalEntry: Entry, onlyAfter: string, removeOriginal: boolean = false) {
        return this.deleteRecurrencesEntries(this.computeDeleteRecurrence(originalEntry, onlyAfter, removeOriginal));
    }

    computeDeleteRecurrence(originalEntry: Entry, onlyAfter: string, removeOriginal: boolean = false) {
        let res = [];
        if (originalEntry.repeatId) {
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
        }
        return res;
    }

    modifyRecurrence(modifiedEntry: Entry, onlyAfter: string) {
        return this.saveRecurrencesEntries(this.computeModifyRecurrence(modifiedEntry, onlyAfter));
    }

    computeModifyRecurrence(modifiedEntry: Entry, onlyAfter: string) {
        let res = [];
        if (modifiedEntry.repeatId) {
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
        }
        return res;
    }

    saveRepeatAndEntries(repeat: Repeat, day: Day, entry: Entry) {
        let deleteEntries = this.computeDeleteRecurrence(entry, day.date);
        let newEntries = this.computeCreateRecurrence(day, entry);
        let data = {
            "repeat": formatRepeat(repeat),
            "deleteEntries": deleteEntries,
            "newEntries": newEntries
        };
        let deferred = this.$q.defer();
        let promise = http.put("/homeworks/" + this._id + "/entries/repeat", cleanJSON(data));
        promise.then(res => {
            this.modified["$date"] = new Date();
            deferred.resolve(true);
        }).catch(errorHandler(deferred));
        return deferred.promise ;
    }

    removeRepeatAndEntries(repeat: Repeat, day: Day, entry: Entry) {
        let deleteEntries = this.computeDeleteRecurrence(entry, day.date);
        let data = {
            "repeatid": repeat.id,
            "entryid": entry._id,
            "date": day.date,
            "deleteEntries": deleteEntries,
        };
        let deferred = this.$q.defer();
        let promise = http.put("/homeworks/" + this._id + "/entries/repeat/delete", cleanJSON(data));
        promise.then(res => {
            this.modified["$date"] = new Date();
            deferred.resolve(true);
        }).catch(errorHandler(deferred));
        return deferred.promise ;
    }
}

function errorHandler(deferred) {
    return function(err) {
        notify.error('homeworks.error');
        deferred.reject('homeworks.error');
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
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

	constructor(){
        this.rights = new Rights<Notebook>(this);
        this.data = [];
        this.repeats = []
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
		await http.put("/homeworks/" + this._id + "/entries", cleanJSON(formatDay(day, this.repeats)));
    }

    async deleteEntry(day: Day, entry: Entry){
        let dayToUpdate: Day = day;
        if (isRecurrence(day, entry, this.repeats)) {
            for (let i = 0; i < this.data.length; i++) {
                if (!isRecurrence(this.data[i], entry, this.repeats)) {
                    dayToUpdate = this.data[i];
                    break;
                }
            }
        }
        dayToUpdate.entries = dayToUpdate.entries.filter(e=>e!==entry);
        this.deleteRecurrence();
        this.createRecurrence();
        await http.put("/homeworks/" + this._id + "/entries", cleanJSON(formatDay(dayToUpdate, this.repeats)));
    }

    async saveEntries(day: Day){
        await http.put("/homeworks/" + this._id + "/entries", cleanJSON(formatDay(day, this.repeats)));
        await this.saveRecurrences(day);
    }

    async saveRecurrences(day: Day) {
        for (let i = 0; i < day.entries.length; i++) {
            if (isRecurrence(day, day.entries[i], this.repeats)) {
                for (let j = 0; j < this.data.length; j++) {
                    if (!isRecurrence(this.data[j], day.entries[i], this.repeats)) {
                        await this.saveEntries(this.data[j]);
                        break;
                    }
                }
            }
        }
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
            "thumbnail": (this.thumbnail === undefined ? "" : this.thumbnail),
            "repeats": this.repeats.map(repeat => cleanJSON(formatRepeat(repeat)))
        });
        NotebookCollection.unsync();
        notify.info('homeworks.notify.saved');
    }

	async update(){
        await http.put(API_PATH + '/' + this._id, {
            "title": this.title,
            "thumbnail": this.thumbnail,
            "repeats": this.repeats.map(repeat => cleanJSON(formatRepeat(repeat)))
        });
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
            loop: for (let i = 0; i < this.data.length; i++) {
                for (let j = 0; j < this.data[i].entries.length; j++) {
                    if (this.data[i].entries[j].repeatId == repeat.id) {
                        repeat._firstOccurrenceDate = this.data[i].date;
                        break loop;
                    }
                }
            }
        });
        this.createRecurrence();
        this.rights.fromBehaviours();
    }

    deleteRecurrence(restrictEntry?: Entry) {
        this.data.forEach(item => {
			if (item.entries) {
				item.entries = item.entries.filter(entry => {
                    let isNotRecurrent = !isRecurrence(item, entry, this.repeats);
                    let isRestrictEntry = restrictEntry ? restrictEntry._id != entry._id : false;
                    return isNotRecurrent || isRestrictEntry;
                });
            }
        });
    }

    createRecurrence() {
        var that = this;
        this.data.forEach(item => {
			if (item.entries) {
				item.entries.forEach(entry => {
					if (entry.repeatId && !isRecurrence(item, entry, this.repeats)) {
						let repeat = that.repeats.find(repeat => repeat.id == entry.repeatId);
						if (repeat) {
							let itemdate = moment(item.date).startOf('day');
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
								let index = that.data.findIndex(dataitem => dataitem.date == newDate);
								if (index != -1) {
									if (!that.data[index].entries) {
										that.data[index].entries = [];
									}
									that.data[index].entries.push(entry);
								} else {
									that.data.push({
										date: newDate,
										entries: [entry]
									})
                                }
                                addPace();
							}
						}
					}
				});
			}
		});
    }
}

function isRecurrence(day: Day, entry: Entry, repeats: Repeat[]) {
    if (entry.repeatId) {
        let repeat = repeats.findIndex(repeat => repeat.id == entry.repeatId);
        if (repeat != -1) {
            return repeats[repeat]["_firstOccurrenceDate"] != day.date;
        }
    }
    return false;
}

function formatDay(day: Day, repeats: Repeat[]): SchemaValidDay {
    return {
        date: day.date,
        entries: day.entries.filter(item => !isRecurrence(day, item, repeats)).map(formatEntry)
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
        endDate: repeat._endDate.toISOString(),
        pattern: repeat.pattern
    }
}
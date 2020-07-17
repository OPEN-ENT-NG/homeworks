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
            entry.isRecurrence = false;
        }));
        this.repeats.forEach(repeat => repeat._endDate = new Date(repeat.endDate));
        this.createRecurrence();
        this.rights.fromBehaviours();
    }

    deleteRecurrence() {
        this.data.forEach(item => {
			if (item.entries) {
				item.entries = item.entries.filter(entry => !entry.isRecurrence);
            }
        });
    }

    createRecurrence() {
        var that = this;
        this.data.forEach(item => {
			if (item.entries) {
				item.entries.forEach(entry => {
					if (entry.repeatId && !entry.isRecurrence) {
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
							while(itemdate.isBefore(endDate)) {
								let newDate = itemdate.format('YYYY-MM-DD');
								let index = that.data.findIndex(dataitem => dataitem.date == newDate);
								if (index != -1) {
									if (!that.data[index].entries) {
										that.data[index].entries = [];
									}
									that.data[index].entries.push({title: entry.title, value: entry.value,
										isRecurrence: true, _id: entry._id, repeatId: entry.repeatId});
								} else {
									that.data.push({
										date: newDate,
										entries: [{title: entry.title, value: entry.value,
											isRecurrence: true, _id: entry._id, repeatId: entry.repeatId}]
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

function formatDay(day: Day): SchemaValidDay {
    return {
        date: day.date,
        entries: day.entries.filter(item => !item.isRecurrence).map(formatEntry)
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
import { Selection, Mix, Provider } from 'entcore-toolkit';
import { Notebook } from './notebook';

export class NotebookCollection {
    static all: Notebook[] = [];
    static notebooks: Selection<Notebook> = new Selection(NotebookCollection.all);
    static folder = 'mine';
    static provider: Provider<Notebook>;

    static unsync(){
        this.provider.isSynced = false;
    }

    static deselectAll(){
        this.notebooks.deselectAll();
    }

    static async sync(forceRefresh?: boolean){
        if(!this.provider){
            this.provider = new Provider<Notebook>("homeworks/list", Notebook);
        }
        if (forceRefresh)
            this.provider.refresh();
        let data = await this.provider.data();
        const all = await Promise.all(data.map(async d => {
            await d.rights.fromBehaviours();
            return d
        }));
        this.all.splice(0, this.all.length);
        all.forEach(a=>this.all.push(a))
    }

    static async remove(){
        for(const notebook of this.notebooks.selected){
            if(notebook.trashed){
                await notebook.delete();
                this.unsync();
            }
            else{
                await notebook.trash();
            }
        }
        await this.sync();
    }

    static async restore(){
        for(const notebook of this.notebooks.selected){
            await notebook.restore();
        }
    }
}
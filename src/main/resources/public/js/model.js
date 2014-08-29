////////////////////
//  [NOTEBOOKS]   //

function Notebook(){}
Notebook.prototype = {
	API_PATH 	: "/homeworks",

	delete 		: function(){ return http().delete	(this.API_PATH + '/' + this._id).done(function(){ notify.info('homeworks.notify.deleted') }) },
	trash 		: function(){ return http().put		(this.API_PATH + '/' + this._id + '/trash').done(function(){ notify.info('homeworks.notify.trashed') }) },
	restore 	: function(){ return http().put		(this.API_PATH + '/' + this._id + '/recover').done(function(){ notify.info('homeworks.notify.restored') }) },
	create 		: function(hook){
		var notebook = this
		return http().postJson(this.API_PATH, {
			"title": 		notebook.title,
			"thumbnail": 	(notebook.thumbnail === undefined ? "" : notebook.thumbnail)
		}).done(function(){ notify.info('homeworks.notify.saved'); hook() })
	},
	update : function(hook){
		var notebook = this
		return http().putJson(this.API_PATH + '/' + this._id, {
			"title": 		notebook.title,
			"thumbnail": 	notebook.thumbnail
		}).done(function(){ notify.info('homeworks.notify.modified'); hook() })
	},
    get : function(hook){
        var notebook = this
        return http().get(this.API_PATH + "/get/" + this._id).done(function(data){
            for (var prop in data) {
                if (data.hasOwnProperty(prop)){
                    notebook[prop] = data[prop]
                }
            }
            hook()
        })
    }
}

//  [/NOTEBOOKS]  //
////////////////////

//////////////////////////////
//  [NOTEBOOK COLLECTION]   //

function NotebookCollection(){
	this.collection(Notebook, {
		behaviours: 'homeworks',
		folder: 'mine',
		sync: function(){
			http().get("homeworks/list").done(function(data){
				this.load(data)
				this.all.forEach(function(item){ delete item.data })
			}.bind(this))
		},
		remove: function(){
			collection = this
			var parsedCount = 0
			this.selection().forEach(function(item){
				if(collection.folder === 'trash'){
					item.delete().done(function(){
						if(++parsedCount === collection.selection().length)
							collection.sync()
					})
				}
				else{
					item.trash().done(function(){
						if(++parsedCount === collection.selection().length)
							collection.sync()
					})
				}
			})
		},
		restore: function(){
			collection = this
			var parsedCount = 0
			this.selection().forEach(function(item){
				item.restore().done(function(){
					if(++parsedCount === collection.selection().length)
						collection.sync()
				})
			})
		}
	})
}

//  [/NOTEBOOK COLLECTION]  //
//////////////////////////////

model.build = function(){
	model.me.workflow.load(['homeworks'])
	this.makeModels([Notebook, NotebookCollection])

	this.notebookCollection = new NotebookCollection()
}

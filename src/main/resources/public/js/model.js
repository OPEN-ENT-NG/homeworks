//  [NOTEBOOKS]   //
function Notebook(){}
Notebook.prototype.API_PATH = "/homeworks"

Notebook.prototype.delete 	= function(){ return http().delete	(this.API_PATH + '/' + this._id) }
Notebook.prototype.trash 	= function(){ return http().put		(this.API_PATH + '/' + this._id + '/trash') }
Notebook.prototype.restore 	= function(){ return http().put		(this.API_PATH + '/' + this._id + '/recover') }

Notebook.prototype.create = function(){
	notebook = this
	return http().postJson(this.API_PATH, {
  		"title": 		notebook.title,
		"thumbnail": 	(typeof notebook.thumbnail === "undefined" ? "" : notebook.thumbnail)
	})
}
Notebook.prototype.update = function(){

}
//  [/NOTEBOOKS]  //

model.build = function(){
	model.me.workflow.load(['homeworks'])
	this.makeModels([Notebook])

	this.collection(Notebook, {
		folder: 'mine',
		sync: function(){
			http().get("homeworks/list").done(function(data){
				this.load(data)
			}.bind(this))
		},
		remove: function(){
			collection = this
			this.selection().forEach(function(item){
				if(collection.folder === 'trash'){
					item.delete().done(function(){ collection.sync() })
				}
				else{
					item.trash().done(function(){ collection.sync() })
				}
			})
		},
		restore: function(){
			collection = this
			this.selection().forEach(function(item){
				item.restore().done(function(){ collection.sync() })
			})
		}
	})

}

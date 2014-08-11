// [NOTEBOOKS] //
function Notebook(){}

Notebook.prototype.sync = function(){
	var notebook_obj = this
	http().get("homeworks/list").done(function(data){
		notebook_obj.notebookList.load(data)
	})
}
// [/NOTEBOOKS] //

model.build = function(){
	model.me.workflow.load(['homeworks'])
	this.makeModels([Notebook])

	this.collection(Notebook, {
		sync: function(){
			http().get("homeworks/list").done(function(data){
				this.load(data)
			}.bind(this))
		}
	})

}

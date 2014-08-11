//  [NOTEBOOKS]   //
function Notebook(){}
//  [/NOTEBOOKS]  //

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

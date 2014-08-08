function Notebook(){}

model.build = function(){
	model.me.workflow.load(['homeworks'])
	this.makeModels([Notebook])

	this.collection(Notebook)

}

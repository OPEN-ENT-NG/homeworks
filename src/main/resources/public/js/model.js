function Homework(){

}

function Textbook(){
	this.collection(Homework);
}

model.build = function(){
	model.me.workflow.load(['homeworks']);
	this.makeModels([Homework, Textbook]);
	this.makePermanent(Textbook);
};
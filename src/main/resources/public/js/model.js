//  [NOTEBOOKS]   //
function Notebook(){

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
			folder = this.folder
			this.selection().forEach(function(item){
				if(folder === 'trash'){
					http().delete('/homeworks/' + item._id);
				}
				else{
					http().put('/homeworks/' + item._id + '/trash');
				}
			})
			this.sync()
		},
		restore: function(){
			this.selection().forEach(function(item){
				http().put('/homeworks/' + item._id + '/recover');
			})
			this.sync()
		}
	})

}

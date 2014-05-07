function HomeworksController($scope, template){
	$scope.template = template;
	$scope.currentTextbook = {};

	model.on('textbooks.sync', function(){
		if(model.textbooks.mixed.length() > 1 || model.me.workflow.homeworks.create){
			model.me.workflow.homeworks.library = true;
		}
		if(model.me.workflow.homeworks.library){
			template.open('main', 'library');
		}
		else{
			$scope.currentTextbook = model.textbooks.shared.first();
			if($scope.currentTextbook === undefined){
				template.open('main', 'no-textbook');
			}
			else{
				template.open('main', 'viewer');
			}
		}
		$scope.$apply();
	});
}

function LibraryController($scope){

}

function TextbookController($scope){

}
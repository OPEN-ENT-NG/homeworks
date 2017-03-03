import { template, ng } from 'entcore';
import { Notebook, NotebookCollection } from '../model';
import { moment } from 'entcore/libs/moment/moment';

export let homeworksController = ng.controller('HomeworksController', ['$scope', '$rootScope', 'route', 'model', ($scope, $rootScope, route, model) => {
    $scope.template = template;
    
	$scope.display = {
        pickedDay: moment()
    };

    $scope.lightboxes = {};

    $scope.notebook = {
        current: new Notebook(),
        list: NotebookCollection
    };

    $rootScope.$on('share-updated', () => {
        $scope.notebook.list.unsync();
		$scope.notebook.list.sync();
	});

	route({
		defaultView: async () => {
            template.open('main', 'library');
            await $scope.notebook.list.sync();
            $scope.$apply();
		},
        viewNotebook: async (params) => {
            $scope.notebook.current._id  = params.id;
            try{
                await $scope.notebook.current.get();
                template.open('main', 'notebook');
            }
            catch(e){
                template.open('main', 'notfound');
            }
        }
	});

	$scope.longDate = function(dateStr){
		return moment(dateStr).format('DD MMMM YYYY');
	};
}]);
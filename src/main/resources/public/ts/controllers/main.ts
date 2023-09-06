import { template, ng, ui } from 'entcore';
import { Notebook, NotebookCollection, Preference } from '../model';
import { moment } from 'entcore';

export let homeworksController = ng.controller('HomeworksController', ['$scope', '$rootScope', 'route', 'model', '$q', ($scope, $rootScope, route, model, $q) => {
    $scope.template = template;
    
	$scope.display = {
        pickedDay: moment()
    };

    $scope.lightboxes = {};

    $scope.notebook = {
        current: new Notebook(),
        list: NotebookCollection
    };

    Notebook._$q = $q;

    // Url of the homepage of this application (works only because we use hash routing)
    $scope.homeurl = window.location.origin + window.location.pathname;

	route({
		defaultView: async () => {
            template.open('main', 'library');
            await $scope.notebook.list.sync();
            $scope.$apply();
		},
        viewNotebook: (params) => {
            $scope.notebook.current._id  = params.id;
            $scope.notebook.current.get()
                .then(res => {
                    template.open('main', 'notebook')
                })
                .catch(err => template.open('main', 'notfound'));
        }
	});

	$scope.longDate = function(dateStr){
		return moment(dateStr).format('DD MMMM YYYY');
    };

}]);
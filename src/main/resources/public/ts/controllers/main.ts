import { template, ng, ui } from 'entcore';
import { Notebook, NotebookCollection, Preference } from '../model';
import { moment } from 'entcore';

export let homeworksController = ng.controller('HomeworksController', ['$scope', '$rootScope', 'route', 'model', '$q', ($scope, $rootScope, route, model, $q) => {
    $scope.template = template;
    
	$scope.display = {
        pickedDay: moment(),
        quickStart: false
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
                .then(res => template.open('main', 'notebook'))
                .catch(err => template.open('main', 'notfound'));
        }
	});

	$scope.longDate = function(dateStr){
		return moment(dateStr).format('DD MMMM YYYY');
    };

    $scope.showHelpBox = function(): boolean {
        return model.me.workflow.homeworks.create || $scope.notebook.current.myRights.contrib || $scope.notebook.current.myRights.manager;
    }

    ui.getCurrentThemeConf().then(conf => {
        if (conf.parent == 'panda') { // display helpBox only in 1D
            Preference.getPreference().then(pref => {
                let prefAsJson = JSON.parse(pref.data.preference) || {};
                $scope.display.quickStart = !prefAsJson.quickstart || prefAsJson.quickstart == "notviewed";
            }).catch(handleError);
        }
    }).catch(handleError);

    $scope.onQuickstartFinished = function () {
        Preference.getPreference().then(pref => {
            const previous = JSON.parse(pref.data.preference) || {};
            const viewed = { quickstart: "viewed" };
            const current = { ...previous, ...viewed };
            Preference.setPreference(current).catch(handleError);
        }).catch(handleError);
    }

    function handleError(err) {
        console.warn("[Homeworks] Error: " + err);
    }

}]);
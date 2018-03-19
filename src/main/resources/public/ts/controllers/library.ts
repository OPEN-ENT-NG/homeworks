import { ng, notify, template } from 'entcore';
import { Notebook } from '../model';

export let folderController = ng.controller('FolderController', ['$scope', 'model', ($scope, model) => {
	template.open('library/list', 'library/icons-list');
	template.open('library/toaster', 'library/toaster');
	
	$scope.filterNotebooks = {};
	$scope.select = { all: false };
	$scope.ordering = 'title';

	const defaultView = () => {
		if(model.me.workflow.homeworks.create !== true){
            $scope.listShared();
        }
		else{
            $scope.listMine();
        }
	};

	const refreshListing = async (folder) => {
		$scope.select.all = false;
		await $scope.notebook.list.sync(true);
		if(typeof folder === "string"){
			$scope.notebook.list.folder = folder;
		}
		if(!template.contains('library/list', 'library/table-list') && !$scope.template.contains('library/list', 'library/icons-list')){
			template.open('library/list', 'library/icons-list');
		}
		$scope.$apply();
	}

	$scope.closeInfos = () => defaultView();
	$scope.shareNotebook = () => $scope.lightboxes.share = true;
	$scope.removeIcon = () => $scope.notebook.current.thumbnail = "";

	$scope.refreshIcons = async () => {
		await $scope.notebook.list.unsync();
		await $scope.notebook.list.sync();
		$scope.$apply();
	}

	$scope.listMine = () => {
		$scope.filterNotebooks = (item: Notebook) => item.owner.userId === model.me.userId && !item.trashed;
		refreshListing("mine");
	};

	$scope.listShared = () => {
		$scope.filterNotebooks = (item: Notebook) => item.owner.userId !== model.me.userId && !item.trashed;
		refreshListing("shared");
	};

	$scope.listDeleted = () => {
		$scope.filterNotebooks = (item: Notebook) => item.trashed;
		refreshListing("trash");
	}

	$scope.switchAll = () => {
		if($scope.select.all){
			$scope.notebook.list.notebooks.all
				.filter($scope.filterNotebooks)
				.filter(item => item.myRights.manager !== undefined )
				.forEach(item => item.selected = true);
		}
		else{
			$scope.notebook.list.deselectAll()
		}
	}

	$scope.orderBy = (what) => {
		$scope.ordering = ($scope.ordering === what ? '-' + what : what);
	}

	$scope.openNotebook = async (notebook) => {
		$scope.notebook.current = notebook;
		await notebook.get();
		template.open('main', 'notebook');
		$scope.$apply();
	};

	$scope.newNotebook = () => {
		$scope.notebook.current = new Notebook();
		$scope.notebook.list.notebooks.deselectAll();
		$scope.select.all = false;
		template.open('library/list', 'library/notebook-infos');
	};

	$scope.editInfos = () => {
		$scope.notebook.current = $scope.notebook.list.notebooks.selected[0];
		template.open('library/list', 'library/notebook-infos');
	};

	$scope.saveInfos = async () => {
		if(!$scope.notebook.current.title){
			notify.error('homeworks.title.missing');
			return;
		}
		
		await $scope.notebook.current.save();
		defaultView();
	}

	$scope.removeSelection = async () => {
		await $scope.notebook.list.remove();
		refreshListing(null);
		$scope.$apply();
	}

	$scope.restoreSelection = async () => {
		await $scope.notebook.list.restore();
		$scope.listDeleted();
		$scope.$apply();
	}

	defaultView();
}])
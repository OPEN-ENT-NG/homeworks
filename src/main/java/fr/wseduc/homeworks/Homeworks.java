package fr.wseduc.homeworks;

import fr.wseduc.homeworks.controllers.ActionFilter;
import fr.wseduc.homeworks.controllers.HomeworksController;
import fr.wseduc.webutils.Server;
import fr.wseduc.webutils.request.filter.SecurityHandler;

public class Homeworks extends Server {

	@Override
	public void start() {
		super.start();

		HomeworksController controller = new HomeworksController(vertx, container, rm, securedActions);
		controller.get("", "view");
		controller.get("/create", "createView");

		SecurityHandler.addFilter(
				new ActionFilter(controller.securedUriBinding(), container.config(), vertx)
		);
	}

}

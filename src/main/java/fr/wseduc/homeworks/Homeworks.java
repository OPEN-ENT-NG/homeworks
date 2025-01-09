package fr.wseduc.homeworks;

import fr.wseduc.homeworks.explorer.HomeworksExplorerPlugin;
import io.vertx.core.Promise;
import org.entcore.common.http.BaseServer;
import org.entcore.common.http.filter.ShareAndOwner;
import org.entcore.common.mongodb.MongoDbConf;
import org.entcore.common.service.impl.MongoDbRepositoryEvents;
import io.vertx.core.Handler;
import io.vertx.core.json.JsonArray;

import fr.wseduc.homeworks.controllers.HomeworksController;

import java.util.HashMap;
import java.util.Map;

public class Homeworks extends BaseServer {

	// Define the explorer application name
	public static final String APPLICATION = "homeworks";
	// Define the explorer type
	public static final String TYPE = "homeworks";
	// Define the collection name
	public final static String HOMEWORKS_COLLECTION = "homeworks";
	// The explorer plugin
	private HomeworksExplorerPlugin plugin;

	@Override
	public void start(Promise<Void> startPromise) throws Exception {
		super.start(startPromise);
		addController(new HomeworksController(HOMEWORKS_COLLECTION, plugin));
		MongoDbConf.getInstance().setCollection(HOMEWORKS_COLLECTION);

		// Define resource filter
		setDefaultResourceFilter(new ShareAndOwner());
		setRepositoryEvents(new MongoDbRepositoryEvents(vertx));
		startPromise.tryComplete();
	}

}

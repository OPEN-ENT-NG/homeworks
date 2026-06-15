package fr.wseduc.homeworks;

import fr.wseduc.homeworks.explorer.HomeworksExplorerPlugin;
import io.vertx.core.Future;
import io.vertx.core.Promise;
import org.entcore.common.explorer.IExplorerPluginClient;
import org.entcore.common.explorer.impl.ExplorerRepositoryEvents;
import org.entcore.common.http.BaseServer;
import org.entcore.common.http.filter.ShareAndOwner;
import org.entcore.common.mongodb.MongoDbConf;
import org.entcore.common.service.impl.MongoDbRepositoryEvents;

import fr.wseduc.homeworks.controllers.HomeworksController;

import java.util.HashMap;
import java.util.Map;

public class Homeworks extends BaseServer {

	public static final String MANAGER_RIGHT = "fr-wseduc-homeworks-controllers-HomeworksController|deleteHomeworks";
	// Define the explorer application name
	public static final String APPLICATION = "homeworks";
	// Define the explorer type
	public static final String TYPE = "homeworks";
	// Define the collection name
	public final static String HOMEWORKS_COLLECTION = "homeworks";
	// The explorer plugin
	private HomeworksExplorerPlugin plugin;


	@Override
	public void start(final Promise<Void> startPromise) throws Exception {
		final Promise<Void> promise = Promise.promise();
		super.start(promise);
		promise.future()
				.compose(init -> initHomeworks())
				.onComplete(startPromise);
	}

	public Future<Void> initHomeworks() {
		return HomeworksExplorerPlugin.create(securedActions).compose(p -> {
            this.plugin = p;
            // Add the controller
            addController(new HomeworksController(HOMEWORKS_COLLECTION, this.plugin));

            // Define the main collection
            MongoDbConf.getInstance().setCollection(HOMEWORKS_COLLECTION);

            // Define resource filter
            setDefaultResourceFilter(new ShareAndOwner());

            // Create Repository Event with Explorer Proxy
            final IExplorerPluginClient mainClient = IExplorerPluginClient.withBus(vertx, APPLICATION, TYPE);
            final Map<String, IExplorerPluginClient> pluginClientPerCollection = new HashMap<>();
            pluginClientPerCollection.put(HOMEWORKS_COLLECTION, mainClient);
		    setRepositoryEvents(new ExplorerRepositoryEvents(new MongoDbRepositoryEvents(vertx, MANAGER_RIGHT, null, null), pluginClientPerCollection, mainClient));

            // Start Explorer plugin
            this.plugin.start();
            return Future.succeededFuture();
        });
	}

	@Override
	public void stop() throws Exception {
		super.stop();

		// Stop explorer plugin if started
		if (this.plugin != null) {
			this.plugin.stop();
		}
	}

}

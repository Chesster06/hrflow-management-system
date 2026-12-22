import 'package:http/http.dart' as http;

import 'api_client_native.dart'
    if (dart.library.js_interop) 'api_client_web.dart'
    as platform;

http.Client createPlatformApiClient() => platform.createApiClient();

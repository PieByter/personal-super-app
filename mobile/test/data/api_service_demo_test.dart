import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:personal_super_app/core/constants.dart';
import 'package:personal_super_app/data/api_service.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  const secureStorageChannel = MethodChannel(
    'plugins.it_nomads.com/flutter_secure_storage',
  );

  setUp(() {
    SharedPreferences.setMockInitialValues({});
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockMethodCallHandler(secureStorageChannel, (call) async => null);
  });

  tearDown(() {
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockMethodCallHandler(secureStorageChannel, null);
  });

  test('demo mode persists the flag and sign out clears it', () async {
    final api = ApiService();
    await api.init();

    expect(await api.isLoggedIn(), isFalse);

    await api.enterDemoMode();
    expect(api.isDemoMode, isTrue);
    expect(await api.isLoggedIn(), isTrue);

    final prefs = await SharedPreferences.getInstance();
    expect(prefs.getBool(StorageKeys.demoMode), isTrue);

    // Sign out: demo flag and tokens are cleared.
    await api.clearTokens();
    expect(api.isDemoMode, isFalse);
    expect(await api.isLoggedIn(), isFalse);
    expect(prefs.getBool(StorageKeys.demoMode), isNull);
  });
}

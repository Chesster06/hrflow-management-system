import 'package:flutter/foundation.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';

import 'Shared/app_preferences.dart';
import 'Shared/app_colors.dart';
import 'Views/app_shell_view.dart';

void main() {
  LicenseRegistry.addLicense(() async* {
    final license = await rootBundle.loadString('assets/fonts/OFL.txt');
    yield LicenseEntryWithLineBreaks(['Inter'], license);
  });
  runApp(const HrmsApp());
}

class HrmsApp extends StatelessWidget {
  const HrmsApp({super.key});

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: AppPreferences.instance,
    builder: (context, _) => MaterialApp(
      title: 'HRMS',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        splashFactory: InkRipple.splashFactory,
        splashColor: brandBlue.withValues(alpha: .16),
        highlightColor: brandBlue.withValues(alpha: .07),
        fontFamily: !kIsWeb && defaultTargetPlatform == TargetPlatform.iOS
            ? null
            : 'Inter',
        colorScheme: ColorScheme.fromSeed(seedColor: brandBlue),
        scaffoldBackgroundColor: Colors.white,
      ),
      darkTheme: ThemeData(
        useMaterial3: true,
        brightness: Brightness.dark,
        splashFactory: InkRipple.splashFactory,
        splashColor: brandBlue.withValues(alpha: .22),
        highlightColor: brandBlue.withValues(alpha: .1),
        fontFamily: !kIsWeb && defaultTargetPlatform == TargetPlatform.iOS
            ? null
            : 'Inter',
        colorScheme: ColorScheme.fromSeed(
          seedColor: brandBlue,
          brightness: Brightness.dark,
        ),
        scaffoldBackgroundColor: const Color(0xFF111827),
      ),
      themeMode: AppPreferences.instance.themeMode,
      home: const AppShellView(),
    ),
  );
}

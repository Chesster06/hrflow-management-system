import 'package:flutter/material.dart';

import 'Shared/app_colors.dart';
import 'Views/app_shell_view.dart';

void main() => runApp(const HrmsApp());

class HrmsApp extends StatelessWidget {
  const HrmsApp({super.key});

  @override
  Widget build(BuildContext context) => MaterialApp(
    title: 'HRMS',
    debugShowCheckedModeBanner: false,
    theme: ThemeData(
      useMaterial3: true,
      colorScheme: ColorScheme.fromSeed(seedColor: brandBlue),
      scaffoldBackgroundColor: Colors.white,
    ),
    home: const AppShellView(),
  );
}

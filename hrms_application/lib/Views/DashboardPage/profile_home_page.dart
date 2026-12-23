import 'package:flutter/material.dart';

import '../../Models/employee.dart';
import '../../Shared/app_preferences.dart';
import '../../Shared/app_colors.dart';

class ProfileHomePage extends StatefulWidget {
  const ProfileHomePage({
    super.key,
    required this.employee,
    required this.onOpenPersonalInformation,
    required this.onOpenSettings,
    required this.onLogout,
  });

  final Employee employee;
  final VoidCallback onOpenPersonalInformation;
  final VoidCallback onOpenSettings;
  final VoidCallback onLogout;

  @override
  State<ProfileHomePage> createState() => _ProfileHomePageState();
}

class _ProfileHomePageState extends State<ProfileHomePage> {
  Future<void> _confirmLogout() async {
    final shouldLogout = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        icon: const Icon(Icons.logout_rounded, color: Color(0xFFC6535F)),
        title: Text(AppPreferences.instance.text('Log out?')),
        content: Text(
          AppPreferences.instance.text(
            'Are you sure you want to log out of your account?',
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(false),
            child: Text(AppPreferences.instance.text('Cancel')),
          ),
          FilledButton(
            onPressed: () => Navigator.of(dialogContext).pop(true),
            style: FilledButton.styleFrom(
              backgroundColor: const Color(0xFFC53547),
              foregroundColor: Colors.white,
            ),
            child: Text(AppPreferences.instance.text('Log out')),
          ),
        ],
      ),
    );

    if (shouldLogout == true && mounted) widget.onLogout();
  }

  @override
  Widget build(BuildContext context) {
    final initial = widget.employee.firstName.substring(0, 1).toUpperCase();
    final colors = Theme.of(context).colorScheme;

    return Container(
      color: Theme.of(context).brightness == Brightness.dark
          ? const Color(0xFF111827)
          : const Color(0xFFF6F7F9),
      child: ListView(
        padding: const EdgeInsets.fromLTRB(20, 38, 20, 36),
        children: [
          Center(
            child: Column(
              children: [
                Container(
                  width: 76,
                  height: 76,
                  padding: const EdgeInsets.all(3),
                  decoration: BoxDecoration(
                    color: colors.surfaceContainerHighest,
                    shape: BoxShape.circle,
                  ),
                  child: CircleAvatar(
                    backgroundColor: colors.primaryContainer,
                    child: Text(
                      initial,
                      style: TextStyle(
                        color: colors.onPrimaryContainer,
                        fontSize: 30,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 10),
                Text(
                  widget.employee.name,
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    color: Theme.of(context).colorScheme.onSurface,
                    fontSize: 18,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  'administrator@hrflow.my',
                  style: TextStyle(
                    color: colors.onSurfaceVariant,
                    fontSize: 12,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 21),
          _menuItem(
            icon: Icons.person_outline_rounded,
            title: 'Personal information',
            onTap: widget.onOpenPersonalInformation,
            height: 64,
          ),
          const SizedBox(height: 7),
          _menuItem(
            icon: Icons.settings_outlined,
            title: 'Settings',
            onTap: widget.onOpenSettings,
          ),
          const SizedBox(height: 18),
          Center(
            child: SizedBox(
              width: 152,
              height: 48,
              child: FilledButton.icon(
                onPressed: _confirmLogout,
                icon: const Icon(Icons.logout_rounded, size: 18),
                label: Text(AppPreferences.instance.text('Log out')),
                style: FilledButton.styleFrom(
                  backgroundColor: const Color(0xFFC53547),
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                  textStyle: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _menuItem({
    required IconData icon,
    required String title,
    required VoidCallback onTap,
    Color iconColor = brandBlue,
    double height = 49,
  }) => Material(
    color: Theme.of(context).colorScheme.surface,
    borderRadius: BorderRadius.circular(13),
    child: InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(13),
      child: SizedBox(
        height: height,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 13),
          child: Row(
            children: [
              Icon(icon, size: height > 49 ? 21 : 19, color: iconColor),
              const SizedBox(width: 11),
              Expanded(
                child: Text(
                  AppPreferences.instance.text(title),
                  style: TextStyle(
                    color: Theme.of(context).colorScheme.onSurface,
                    fontSize: height > 49 ? 14 : 13,
                    fontWeight: height > 49 ? FontWeight.w600 : FontWeight.w500,
                  ),
                ),
              ),
              Icon(
                Icons.chevron_right_rounded,
                size: 19,
                color: Theme.of(context).colorScheme.onSurfaceVariant,
              ),
            ],
          ),
        ),
      ),
    ),
  );
}

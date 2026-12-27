import 'package:material_ui/material_ui.dart';

import '../../Shared/app_colors.dart';
import '../../Shared/app_preferences.dart';
import 'device_information_page.dart';

class SettingsPage extends StatelessWidget {
  const SettingsPage({super.key});

  @override
  Widget build(BuildContext context) {
    final preferences = AppPreferences.instance;
    return ListenableBuilder(
      listenable: preferences,
      builder: (context, _) {
        final colors = Theme.of(context).colorScheme;
        return ListView(
          padding: const EdgeInsets.fromLTRB(22, 28, 22, 150),
          children: [
            Text(
              preferences.text('Settings'),
              style: TextStyle(
                color: colors.onSurface,
                fontSize: 28,
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 5),
            Text(
              preferences.text('Personalize your app'),
              style: TextStyle(color: colors.onSurfaceVariant),
            ),
            const SizedBox(height: 23),
            _SettingsSectionCard(
              title: preferences.text('APP'),
              children: [
                _SettingsActionTile(
                  icon: Icons.language_rounded,
                  title: 'Language',
                  value: preferences.text(preferences.language),
                  onTap: () => _chooseOption(
                    context,
                    title: 'Language',
                    options: const ['English', 'Bahasa Melayu'],
                    selected: preferences.language,
                    onSelected: preferences.setLanguage,
                  ),
                ),
                const Divider(height: 14),
                _SettingsActionTile(
                  icon: Icons.palette_outlined,
                  title: 'Appearance',
                  value: preferences.text(preferences.appearance),
                  onTap: () => _chooseOption(
                    context,
                    title: 'Appearance',
                    options: const ['System default', 'Light', 'Dark'],
                    selected: preferences.appearance,
                    onSelected: preferences.setAppearance,
                  ),
                ),
                const Divider(height: 14),
                _SettingsActionTile(
                  icon: Icons.devices_other_rounded,
                  title: 'Device Information',
                  onTap: () => Navigator.of(context).push(
                    MaterialPageRoute<void>(
                      builder: (context) => const DeviceInformationPage(),
                    ),
                  ),
                ),
              ],
            ),
          ],
        );
      },
    );
  }

  Future<void> _chooseOption(
    BuildContext context, {
    required String title,
    required List<String> options,
    required String selected,
    required ValueChanged<String> onSelected,
  }) async {
    final preferences = AppPreferences.instance;
    final colors = Theme.of(context).colorScheme;
    final value = await showModalBottomSheet<String>(
      context: context,
      useSafeArea: true,
      backgroundColor: colors.surface,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(22)),
      ),
      builder: (sheetContext) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(18, 14, 18, 16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(
                  width: 38,
                  height: 4,
                  decoration: BoxDecoration(
                    color: colors.outlineVariant,
                    borderRadius: BorderRadius.circular(4),
                  ),
                ),
              ),
              const SizedBox(height: 18),
              Text(
                preferences.text(title),
                style: TextStyle(
                  color: colors.onSurface,
                  fontSize: 18,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 8),
              for (final option in options)
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  title: Text(
                    preferences.text(option),
                    style: TextStyle(color: colors.onSurface),
                  ),
                  trailing: option == selected
                      ? const Icon(Icons.check_rounded, color: brandBlue)
                      : null,
                  onTap: () => Navigator.of(sheetContext).pop(option),
                ),
            ],
          ),
        ),
      ),
    );

    if (value != null) onSelected(value);
  }
}

class _SettingsActionTile extends StatelessWidget {
  const _SettingsActionTile({
    required this.icon,
    required this.title,
    required this.onTap,
    this.value,
  });

  final IconData icon;
  final String title;
  final String? value;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final preferences = AppPreferences.instance;

    return ListTile(
      contentPadding: EdgeInsets.zero,
      onTap: onTap,
      leading: Icon(icon, color: brandBlue, size: 21),
      title: Text(
        preferences.text(title),
        style: TextStyle(color: colors.onSurface, fontSize: 14),
      ),
      trailing: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (value != null)
            Text(
              value!,
              style: TextStyle(color: colors.onSurfaceVariant, fontSize: 12),
            ),
          const SizedBox(width: 4),
          Icon(Icons.chevron_right_rounded, color: colors.onSurfaceVariant),
        ],
      ),
    );
  }
}

class _SettingsSectionCard extends StatelessWidget {
  const _SettingsSectionCard({required this.title, required this.children});

  final String title;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 8),
      decoration: BoxDecoration(
        color: colors.surface,
        borderRadius: BorderRadius.circular(17),
        border: Border.all(color: colors.outlineVariant.withValues(alpha: .7)),
        boxShadow: [
          BoxShadow(
            color: brandNavy.withValues(alpha: .045),
            blurRadius: 12,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: TextStyle(
              color: colors.onSurfaceVariant,
              fontSize: 10,
              fontWeight: FontWeight.w700,
              letterSpacing: .8,
            ),
          ),
          const SizedBox(height: 7),
          ...children,
        ],
      ),
    );
  }
}

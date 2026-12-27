import 'package:material_ui/material_ui.dart';

import '../../Models/employee.dart';
import '../../Shared/app_preferences.dart';

class PersonalInformationPage extends StatelessWidget {
  const PersonalInformationPage({super.key, required this.employee});

  final Employee employee;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final background = Theme.of(context).brightness == Brightness.dark
        ? const Color(0xFF111827)
        : const Color(0xFFF6F7F9);
    final details = <_InformationRow>[
      _InformationRow(label: 'Full name', value: employee.name),
      _InformationRow(label: 'Employee ID', value: employee.employeeId),
      const _InformationRow(label: 'Email', value: 'administrator@hrflow.my'),
      const _InformationRow(label: 'Phone', value: '+60 12-345 6789'),
      const _InformationRow(label: 'Nationality', value: 'Malaysian'),
      const _InformationRow(label: 'Department', value: 'Human Resources'),
      const _InformationRow(label: 'Position', value: 'HR Manager'),
      const _InformationRow(label: 'Employment type', value: 'Full time'),
      const _InformationRow(label: 'Access status', value: 'Active'),
      const _InformationRow(label: 'Start date', value: '01 Mar 2022'),
    ];

    return Container(
      color: background,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(20, 18, 20, 150),
        children: [
          Text(
            AppPreferences.instance.text('Personal information'),
            style: TextStyle(
              color: colors.onSurface,
              fontSize: 25,
              fontWeight: FontWeight.w700,
              letterSpacing: -.4,
            ),
          ),
          const SizedBox(height: 5),
          Text(
            AppPreferences.instance.text('Your account and employment details'),
            style: TextStyle(color: colors.onSurfaceVariant, fontSize: 13),
          ),
          const SizedBox(height: 24),
          Container(
            decoration: BoxDecoration(
              color: colors.surface,
              borderRadius: BorderRadius.circular(15),
              border: Border.all(color: colors.outlineVariant),
            ),
            child: Column(
              children: [
                for (var index = 0; index < details.length; index++) ...[
                  details[index],
                  if (index < details.length - 1)
                    Divider(
                      height: 1,
                      indent: 15,
                      endIndent: 15,
                      color: colors.outlineVariant.withValues(alpha: .7),
                    ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _InformationRow extends StatelessWidget {
  const _InformationRow({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 15, vertical: 13),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(
            flex: 4,
            child: Text(
              AppPreferences.instance.text(label),
              style: TextStyle(color: colors.onSurfaceVariant, fontSize: 12),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            flex: 6,
            child: Text(
              value,
              textAlign: TextAlign.end,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                color: colors.onSurface,
                fontSize: 13,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

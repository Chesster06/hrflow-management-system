import 'package:material_ui/material_ui.dart';

import '../../Shared/app_preferences.dart';

class AttendanceRecord {
  const AttendanceRecord({
    required this.timestamp,
    required this.status,
    required this.event,
  });

  final DateTime timestamp;
  final String status;
  final String event;
}

class AttendancePage extends StatelessWidget {
  const AttendancePage({super.key, required this.records});

  final List<AttendanceRecord> records;

  @override
  Widget build(BuildContext context) {
    final preferences = AppPreferences.instance;
    final colors = Theme.of(context).colorScheme;
    const tableHeight = 310.0;
    return ListView(
      padding: const EdgeInsets.fromLTRB(22, 28, 22, 150),
      children: [
        Text(
          preferences.text('Attendance'),
          style: TextStyle(
            color: colors.onSurface,
            fontSize: 28,
            fontWeight: FontWeight.w700,
          ),
        ),
        const SizedBox(height: 5),
        Text(
          preferences.text('Your attendance record'),
          style: TextStyle(color: colors.onSurfaceVariant, fontSize: 13),
        ),
        const SizedBox(height: 20),
        Container(
          width: double.infinity,
          clipBehavior: Clip.antiAlias,
          decoration: BoxDecoration(
            color: Colors.black,
            borderRadius: BorderRadius.circular(15),
            border: Border.all(color: colors.outlineVariant),
          ),
          child: SizedBox(
            height: tableHeight,
            child: LayoutBuilder(
              builder: (context, constraints) {
                final tableWidth = constraints.maxWidth < 320
                    ? 320.0
                    : constraints.maxWidth;

                return SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: SizedBox(
                    width: tableWidth,
                    height: tableHeight,
                    child: Column(
                      children: [
                        _AttendanceTableRow(
                          values: const [
                            'DAY',
                            'DATE',
                            'TIME',
                            'STATUS',
                            'EVENT',
                          ],
                          isHeader: true,
                        ),
                        Expanded(
                          child: records.isEmpty
                              ? Center(
                                  child: Text(
                                    preferences.text('No records yet'),
                                    style: const TextStyle(
                                      color: Colors.white,
                                      fontSize: 13,
                                    ),
                                  ),
                                )
                              : ListView.builder(
                                  primary: false,
                                  padding: EdgeInsets.zero,
                                  itemCount: records.length,
                                  itemBuilder: (context, index) {
                                    final record = records[index];
                                    return _AttendanceTableRow(
                                      values: [
                                        _dayName(record.timestamp.weekday),
                                        MaterialLocalizations.of(context)
                                            .formatShortDate(record.timestamp),
                                        TimeOfDay.fromDateTime(
                                          record.timestamp,
                                        ).format(context),
                                        record.status,
                                        record.event,
                                      ],
                                    );
                                  },
                                ),
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
          ),
        ),
        const SizedBox(height: 8),
        Text(
          preferences.text(
            'Preview records are kept only while the app is open.',
          ),
          textAlign: TextAlign.center,
          style: TextStyle(color: colors.onSurfaceVariant, fontSize: 11),
        ),
      ],
    );
  }
}

class _AttendanceTableRow extends StatelessWidget {
  const _AttendanceTableRow({required this.values, this.isHeader = false});

  final List<String> values;
  final bool isHeader;

  static const _columnFlex = [8, 11, 11, 12, 12];

  @override
  Widget build(BuildContext context) => SizedBox(
    height: isHeader ? 42 : 44,
    child: Row(
      children: [
        for (var index = 0; index < values.length; index++)
          Expanded(
            flex: _columnFlex[index],
            child: Container(
              alignment: Alignment.center,
              padding: const EdgeInsets.symmetric(horizontal: 4),
              decoration: BoxDecoration(
                border: Border.all(color: Colors.white24),
              ),
              child: Text(
                AppPreferences.instance.text(values[index]),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                textAlign: TextAlign.center,
                style: TextStyle(
                  color: isHeader
                      ? Colors.white
                      : index == values.length - 1
                      ? values[index] == 'CLOCK IN'
                            ? const Color(0xFF008573)
                            : const Color(0xFFC53547)
                      : Colors.white,
                  fontSize: isHeader ? 9 : 10,
                  fontWeight: isHeader || index == values.length - 1
                      ? FontWeight.w600
                      : FontWeight.w500,
                  letterSpacing: isHeader ? .25 : 0,
                ),
              ),
            ),
          ),
      ],
    ),
  );
}

String _dayName(int weekday) =>
    const ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][weekday - 1];

import 'dart:async';

import 'package:battery_plus/battery_plus.dart';
import 'package:device_info_plus/device_info_plus.dart';
import 'package:flutter/foundation.dart';
import 'package:material_ui/material_ui.dart';
import 'package:package_info_plus/package_info_plus.dart';

import '../../Shared/app_preferences.dart';
import '../../Shared/app_colors.dart';

class DeviceInformationPage extends StatefulWidget {
  const DeviceInformationPage({super.key});

  @override
  State<DeviceInformationPage> createState() => _DeviceInformationPageState();
}

class _DeviceInformationPageState extends State<DeviceInformationPage> {
  final DeviceInfoPlugin _deviceInfo = DeviceInfoPlugin();
  final Battery _battery = Battery();
  late Future<_DeviceSummary> _summaryFuture;
  StreamSubscription<BatteryState>? _batterySubscription;
  int? _batteryLevel;
  BatteryState? _batteryState;
  bool _batteryLoading = true;
  bool _batteryUnavailable = false;

  @override
  void initState() {
    super.initState();
    _summaryFuture = _readDeviceSummary();
    _readBattery();
    _batterySubscription = _battery.onBatteryStateChanged.listen(
      (state) {
        _readBattery(state);
      },
      onError: (Object _) {
        if (!mounted) return;
        setState(() {
          _batteryLoading = false;
          _batteryUnavailable = true;
        });
      },
    );
  }

  @override
  void dispose() {
    _batterySubscription?.cancel();
    super.dispose();
  }

  Future<_DeviceSummary> _readDeviceSummary() async {
    final packageInfo = await PackageInfo.fromPlatform();
    late final String deviceName;
    late final String operatingSystem;
    late final String osVersion;

    if (kIsWeb) {
      final webInfo = await _deviceInfo.webBrowserInfo;
      deviceName = webInfo.browserName.name;
      operatingSystem = 'Web';
      osVersion = 'Browser environment';
    } else if (defaultTargetPlatform == TargetPlatform.android) {
      final androidInfo = await _deviceInfo.androidInfo;
      deviceName = androidInfo.name.trim().isEmpty
          ? androidInfo.model
          : androidInfo.name;
      operatingSystem = 'Android';
      osVersion =
          'Android ${androidInfo.version.release} (API ${androidInfo.version.sdkInt})';
    } else if (defaultTargetPlatform == TargetPlatform.iOS) {
      final iosInfo = await _deviceInfo.iosInfo;
      final name = iosInfo.name.trim();
      deviceName = name == 'iPhone' || name == 'iPad'
          ? iosInfo.modelName
          : name;
      operatingSystem = iosInfo.systemName;
      osVersion = iosInfo.systemVersion;
    } else {
      final platformInfo = (await _deviceInfo.deviceInfo).data;
      deviceName = _firstDeviceValue(platformInfo, const [
        'name',
        'computerName',
        'model',
        'productName',
      ]);
      operatingSystem = _firstDeviceValue(platformInfo, const [
        'systemName',
        'productName',
        'prettyName',
      ], fallback: defaultTargetPlatform.name);
      osVersion = _firstDeviceValue(platformInfo, const [
        'systemVersion',
        'displayVersion',
        'version',
        'versionId',
      ]);
    }

    return _DeviceSummary(
      deviceName: deviceName,
      operatingSystem: operatingSystem,
      osVersion: osVersion,
      appVersion: packageInfo.version,
      buildNumber: packageInfo.buildNumber,
    );
  }

  String _firstDeviceValue(
    Map<String, dynamic> data,
    List<String> keys, {
    String fallback = 'Unknown',
  }) {
    for (final key in keys) {
      final value = data[key]?.toString().trim();
      if (value != null && value.isNotEmpty) return value;
    }
    return fallback;
  }

  Future<void> _readBattery([BatteryState? eventState]) async {
    try {
      final level = await _battery.batteryLevel;
      final state = eventState ?? await _battery.batteryState;
      if (!mounted) return;
      setState(() {
        _batteryLevel = level;
        _batteryState = state;
        _batteryLoading = false;
        _batteryUnavailable = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _batteryLoading = false;
        _batteryUnavailable = true;
      });
    }
  }

  String get _batteryStatus {
    final preferences = AppPreferences.instance;
    if (_batteryLoading) return preferences.text('Reading battery status...');
    if (_batteryUnavailable || _batteryState == null) {
      return preferences.text('Unavailable');
    }

    final state = switch (_batteryState!) {
      BatteryState.charging => preferences.text('Charging'),
      BatteryState.connectedNotCharging => preferences.text(
        'Connected, not charging',
      ),
      BatteryState.discharging => preferences.text('Discharging'),
      BatteryState.full => preferences.text('Fully charged'),
      BatteryState.unknown => preferences.text('Unknown'),
    };
    return _batteryLevel == null ? state : '$state - $_batteryLevel%';
  }

  @override
  Widget build(BuildContext context) {
    final preferences = AppPreferences.instance;
    final colors = Theme.of(context).colorScheme;
    return Scaffold(
      backgroundColor: Theme.of(context).brightness == Brightness.dark
          ? const Color(0xFF111827)
          : const Color(0xFFF6F7F9),
      appBar: AppBar(
        backgroundColor: colors.surface,
        surfaceTintColor: Colors.transparent,
        centerTitle: true,
        title: Text(
          preferences.text('Device Information'),
          style: TextStyle(
            color: colors.onSurface,
            fontSize: 16,
            fontWeight: FontWeight.w600,
          ),
        ),
        leading: IconButton(
          onPressed: () => Navigator.of(context).pop(),
          tooltip: preferences.text('Back'),
          icon: Icon(Icons.arrow_back_rounded, color: colors.onSurface),
        ),
      ),
      body: FutureBuilder<_DeviceSummary>(
        future: _summaryFuture,
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const _DeviceInfoLoading();
          }
          if (snapshot.hasError || !snapshot.hasData) {
            return const _DeviceInfoError();
          }

          final summary = snapshot.data!;
          return ListView(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.fromLTRB(20, 20, 20, 36),
            children: [
              _DeviceSummaryCard(summary: summary),
              const SizedBox(height: 16),
              _DeviceInfoSection(
                title: 'DEVICE',
                rows: [
                  _DeviceInfoRow(
                    icon: Icons.smartphone_rounded,
                    label: 'Device name',
                    value: summary.deviceName,
                  ),
                  _DeviceInfoRow(
                    icon: Icons.system_update_alt_rounded,
                    label: 'Operating system',
                    value: '${summary.operatingSystem} ${summary.osVersion}',
                  ),
                  _DeviceInfoRow(
                    icon: Icons.battery_charging_full_rounded,
                    label: 'Battery status',
                    value: _batteryStatus,
                    valueColor: _batteryUnavailable
                        ? const Color(0xFF9A6470)
                        : const Color(0xFF008573),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              _DeviceInfoSection(
                title: 'APPLICATION',
                rows: [
                  _DeviceInfoRow(
                    icon: Icons.sell_outlined,
                    label: 'Version',
                    value: summary.appVersion,
                  ),
                  _DeviceInfoRow(
                    icon: Icons.build_outlined,
                    label: 'Build',
                    value: summary.buildNumber,
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Text(
                preferences.text(
                  'Device data is read directly from this device.',
                ),
                textAlign: TextAlign.center,
                style: const TextStyle(color: Color(0xFF8996A9), fontSize: 11),
              ),
            ],
          );
        },
      ),
    );
  }
}

class _DeviceSummary {
  const _DeviceSummary({
    required this.deviceName,
    required this.operatingSystem,
    required this.osVersion,
    required this.appVersion,
    required this.buildNumber,
  });

  final String deviceName;
  final String operatingSystem;
  final String osVersion;
  final String appVersion;
  final String buildNumber;
}

class _DeviceSummaryCard extends StatelessWidget {
  const _DeviceSummaryCard({required this.summary});

  final _DeviceSummary summary;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: isDark
              ? const [Color(0xFF24344A), Color(0xFF1B293A)]
              : const [Color(0xFFEAF4FF), Colors.white],
        ),
        borderRadius: BorderRadius.circular(19),
        border: Border.all(color: colors.outlineVariant),
      ),
      child: Row(
        children: [
          Container(
            width: 54,
            height: 54,
            decoration: BoxDecoration(
              color: colors.surfaceContainerHighest,
              borderRadius: BorderRadius.circular(17),
            ),
            child: Icon(Icons.devices_rounded, color: colors.primary, size: 28),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  summary.deviceName,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    color: colors.onSurface,
                    fontSize: 17,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 5),
                Text(
                  '${summary.operatingSystem} ${summary.osVersion}',
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    color: colors.onSurfaceVariant,
                    fontSize: 12,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _DeviceInfoSection extends StatelessWidget {
  const _DeviceInfoSection({required this.title, required this.rows});

  final String title;
  final List<_DeviceInfoRow> rows;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.fromLTRB(15, 14, 15, 7),
      decoration: BoxDecoration(
        color: colors.surface,
        borderRadius: BorderRadius.circular(17),
        border: Border.all(color: colors.outlineVariant.withValues(alpha: .7)),
        boxShadow: [
          BoxShadow(
            color: brandNavy.withValues(alpha: .035),
            blurRadius: 10,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            AppPreferences.instance.text(title),
            style: TextStyle(
              color: colors.onSurfaceVariant,
              fontSize: 10,
              fontWeight: FontWeight.w700,
              letterSpacing: .8,
            ),
          ),
          const SizedBox(height: 8),
          for (var index = 0; index < rows.length; index++) ...[
            rows[index],
            if (index < rows.length - 1)
              Divider(height: 1, indent: 42, color: colors.outlineVariant),
          ],
        ],
      ),
    );
  }
}

class _DeviceInfoRow extends StatelessWidget {
  const _DeviceInfoRow({
    required this.icon,
    required this.label,
    required this.value,
    this.valueColor = brandNavy,
  });

  final IconData icon;
  final String label;
  final String value;
  final Color valueColor;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 12),
      child: Row(
        children: [
          Icon(icon, color: brandBlue, size: 20),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  AppPreferences.instance.text(label),
                  style: TextStyle(
                    color: colors.onSurfaceVariant,
                    fontSize: 11,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  value,
                  style: TextStyle(
                    color: valueColor == brandNavy
                        ? colors.onSurface
                        : valueColor,
                    fontSize: 14,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _DeviceInfoLoading extends StatelessWidget {
  const _DeviceInfoLoading();

  @override
  Widget build(BuildContext context) => Center(
    child: Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        const CircularProgressIndicator(strokeWidth: 2.5),
        const SizedBox(height: 14),
        Text(
          AppPreferences.instance.text('Reading device information...'),
          style: TextStyle(
            color: Theme.of(context).colorScheme.onSurfaceVariant,
            fontSize: 13,
          ),
        ),
      ],
    ),
  );
}

class _DeviceInfoError extends StatelessWidget {
  const _DeviceInfoError();

  @override
  Widget build(BuildContext context) => Center(
    child: Padding(
      padding: const EdgeInsets.all(28),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(
            Icons.info_outline_rounded,
            color: Color(0xFF8390A3),
            size: 34,
          ),
          const SizedBox(height: 12),
          Text(
            AppPreferences.instance.text(
              'Device information is unavailable right now.',
            ),
            textAlign: TextAlign.center,
            style: TextStyle(color: Color(0xFF66758B), fontSize: 14),
          ),
        ],
      ),
    ),
  );
}

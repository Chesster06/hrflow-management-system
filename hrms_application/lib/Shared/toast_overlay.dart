import 'dart:async';

import 'package:material_ui/material_ui.dart';

class ToastOverlay extends StatefulWidget {
  const ToastOverlay({
    super.key,
    required this.message,
    required this.onDismiss,
  });

  final String message;
  final VoidCallback onDismiss;

  @override
  State<ToastOverlay> createState() => _ToastOverlayState();
}

class _ToastOverlayState extends State<ToastOverlay>
    with SingleTickerProviderStateMixin {
  late final AnimationController _animationController;
  Timer? _dismissTimer;

  @override
  void initState() {
    super.initState();
    _animationController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 180),
    )..forward();
    _dismissTimer = Timer(const Duration(milliseconds: 1800), _dismiss);
  }

  Future<void> _dismiss() async {
    if (!mounted) return;
    await _animationController.reverse();
    if (mounted) widget.onDismiss();
  }

  @override
  void dispose() {
    _dismissTimer?.cancel();
    _animationController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final safeBottom = MediaQuery.paddingOf(context).bottom;
    final keyboardHeight = MediaQuery.viewInsetsOf(context).bottom;
    final toastMaxWidth = (MediaQuery.sizeOf(context).width - 32)
        .clamp(180.0, 280.0)
        .toDouble();
    final toastAnimation = CurvedAnimation(
      parent: _animationController,
      curve: Curves.easeOutCubic,
    );

    return Positioned(
      left: 12,
      right: 12,
      bottom: safeBottom + keyboardHeight + 28,
      child: Center(
        child: ConstrainedBox(
          constraints: BoxConstraints(maxWidth: toastMaxWidth),
          child: FadeTransition(
            opacity: toastAnimation,
            child: SlideTransition(
              position: Tween<Offset>(
                begin: const Offset(0, .16),
                end: Offset.zero,
              ).animate(toastAnimation),
              child: GestureDetector(
                onTap: _dismiss,
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 13,
                    vertical: 10,
                  ),
                  decoration: BoxDecoration(
                    color: const Color(0xFF202124),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(
                        Icons.error_outline_rounded,
                        size: 18,
                        color: Colors.white,
                      ),
                      const SizedBox(width: 9),
                      Flexible(
                        child: Text(
                          widget.message,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 13,
                            height: 1.25,
                            decoration: TextDecoration.none,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

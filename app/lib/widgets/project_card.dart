import 'dart:io';

import 'package:flutter/material.dart';

import '../models/project.dart';
import '../services/photo_service.dart';
import '../theme/app_theme.dart';

/// Card de projeto usado no feed e na lista de projetos.
/// A cor do selo de categoria muda por categoria (seção 13 do documento).
class ProjectCard extends StatelessWidget {
  final Project project;
  final VoidCallback onTap;
  final VoidCallback onLike;
  final VoidCallback onSave;

  const ProjectCard({
    super.key,
    required this.project,
    required this.onTap,
    required this.onLike,
    required this.onSave,
  });

  Color get _categoryColor {
    switch (project.category) {
      case ProjectCategory.automotivo:
        return AppTheme.accent;
      case ProjectCategory.carrosEmJogos:
        return const Color(0xFF7C5CFF);
      case ProjectCategory.outra:
        return const Color(0xFF2BB673);
    }
  }

  IconData get _categoryIcon {
    switch (project.category) {
      case ProjectCategory.automotivo:
        return Icons.directions_car;
      case ProjectCategory.carrosEmJogos:
        return Icons.sports_esports;
      case ProjectCategory.outra:
        return Icons.build;
    }
  }

  String _dateLabel(DateTime date) {
    final day = date.day.toString().padLeft(2, '0');
    final month = date.month.toString().padLeft(2, '0');
    return '$day/$month/${date.year}';
  }

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Capa: foto escolhida na criação (se houver e o arquivo
            // ainda existir) ou placeholder com o ícone da categoria.
            SizedBox(
              height: 140,
              width: double.infinity,
              child: Stack(
                fit: StackFit.expand,
                children: [
                  if (PhotoService.fileExists(project.coverImagePath))
                    Image.file(
                      File(project.coverImagePath),
                      fit: BoxFit.cover,
                    )
                  else
                    Container(
                      color: _categoryColor.withValues(alpha: 0.25),
                      child: Center(
                        child: Icon(
                          _categoryIcon,
                          size: 56,
                          color: _categoryColor,
                        ),
                      ),
                    ),
                  if (project.isExample)
                    Positioned(
                      top: 10,
                      left: 10,
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 8, vertical: 4),
                        decoration: BoxDecoration(
                          color: Colors.black54,
                          borderRadius: BorderRadius.circular(20),
                        ),
                        child: const Text(
                          'EXEMPLO',
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.bold,
                            color: Colors.white,
                          ),
                        ),
                      ),
                    ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Chip(
                        label: Text(project.category.label),
                        backgroundColor:
                            _categoryColor.withValues(alpha: 0.2),
                        labelStyle: TextStyle(
                          color: _categoryColor,
                          fontWeight: FontWeight.bold,
                          fontSize: 12,
                        ),
                        side: BorderSide.none,
                        visualDensity: VisualDensity.compact,
                      ),
                      const SizedBox(width: 8),
                      Chip(
                        label: Text(project.status.label),
                        visualDensity: VisualDensity.compact,
                        labelStyle: const TextStyle(fontSize: 12),
                      ),
                      const Spacer(),
                      if (project.visibility == ProjectVisibility.privado)
                        const Icon(Icons.lock,
                            size: 16, color: AppTheme.textSecondary),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    project.title,
                    style: const TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    project.description,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(color: AppTheme.textSecondary),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    '${project.ownerName} • ${_dateLabel(project.updatedAt)} • '
                    '${project.updates.length} atualizações no diário',
                    style: const TextStyle(
                      fontSize: 12,
                      color: AppTheme.textSecondary,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      InkWell(
                        onTap: onLike,
                        child: Row(
                          children: [
                            Icon(
                              project.liked
                                  ? Icons.favorite
                                  : Icons.favorite_border,
                              color: project.liked
                                  ? Colors.redAccent
                                  : AppTheme.textSecondary,
                              size: 20,
                            ),
                            const SizedBox(width: 4),
                            Text('${project.likes}'),
                          ],
                        ),
                      ),
                      const SizedBox(width: 20),
                      InkWell(
                        onTap: onSave,
                        child: Icon(
                          project.saved
                              ? Icons.bookmark
                              : Icons.bookmark_border,
                          color: project.saved
                              ? AppTheme.accent
                              : AppTheme.textSecondary,
                          size: 20,
                        ),
                      ),
                      const Spacer(),
                      const Text(
                        'Ver projeto',
                        style: TextStyle(
                          color: AppTheme.accent,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const Icon(Icons.chevron_right,
                          color: AppTheme.accent, size: 18),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

import 'package:flutter/material.dart';

import '../models/project.dart';
import '../services/store.dart';
import '../widgets/project_card.dart';
import 'project_detail_screen.dart';

/// Início — feed de publicações (documento mestre, seção 6).
/// Mostra projetos públicos e os próprios projetos do usuário.
class HomeScreen extends StatelessWidget {
  final RevoraStore store;
  final void Function(Project project) openProject;

  const HomeScreen({
    super.key,
    required this.store,
    required this.openProject,
  });

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: store,
      builder: (context, _) {
        if (!store.loaded) {
          return const Center(child: CircularProgressIndicator());
        }
        final feed = store.projects
            .where((p) =>
                p.visibility == ProjectVisibility.publico || !p.isExample)
            .toList();
        return RefreshIndicator(
          onRefresh: () => store.load(),
          child: ListView(
            padding: const EdgeInsets.all(16),
            children: [
              const Text(
                'Onde projetos ganham vida\ne histórias são compartilhadas.',
                style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 6),
              const Text(
                'Acompanhe o processo, não só o resultado final.',
                style: TextStyle(color: Colors.grey),
              ),
              const SizedBox(height: 16),
              ...feed.map((project) => ProjectCard(
                    project: project,
                    onTap: () => openProject(project),
                    onLike: () => store.toggleLike(project.id),
                    onSave: () => store.toggleSave(project.id),
                  )),
              if (feed.isEmpty)
                const Padding(
                  padding: EdgeInsets.only(top: 32),
                  child: Center(
                    child: Text('Nenhum projeto ainda. Crie o primeiro!'),
                  ),
                ),
            ],
          ),
        );
      },
    );
  }
}

/// Atalho para abrir o detalhe a partir de qualquer tela.
Future<void> openProjectDetail(
  BuildContext context,
  RevoraStore store,
  Project project,
) {
  return Navigator.of(context).push(
    MaterialPageRoute(
      builder: (_) => ProjectDetailScreen(store: store, project: project),
    ),
  );
}

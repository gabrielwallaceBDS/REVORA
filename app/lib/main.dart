import 'package:flutter/material.dart';

import 'models/project.dart';
import 'screens/create_project_screen.dart';
import 'screens/explore_screen.dart';
import 'screens/home_screen.dart';
import 'screens/profile_screen.dart';
import 'screens/projects_screen.dart';
import 'services/store.dart';
import 'theme/app_theme.dart';

void main() {
  runApp(const RevoraApp());
}

/// REVORA — MVP (Fase 1 + início da Fase 2 do documento mestre).
/// Sem Firebase, sem login em servidor: persistência local.
class RevoraApp extends StatelessWidget {
  const RevoraApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'REVORA',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.dark,
      home: const RevoraHome(),
    );
  }
}

class RevoraHome extends StatefulWidget {
  const RevoraHome({super.key});

  @override
  State<RevoraHome> createState() => _RevoraHomeState();
}

class _RevoraHomeState extends State<RevoraHome> {
  final RevoraStore _store = RevoraStore();
  int _index = 0;

  @override
  void initState() {
    super.initState();
    _store.load();
  }

  void _openProject(Project project) {
    openProjectDetail(context, _store, project);
  }

  void _goToTab(int index) => setState(() => _index = index);

  @override
  Widget build(BuildContext context) {
    final screens = <Widget>[
      HomeScreen(store: _store, openProject: _openProject),
      ProjectsScreen(store: _store, openProject: _openProject),
      CreateProjectScreen(
        store: _store,
        onCreated: () => _goToTab(1),
      ),
      ExploreScreen(store: _store, openProject: _openProject),
      ProfileScreen(store: _store, openProject: _openProject),
    ];
    const titles = ['REVORA', 'Projetos', 'Criar projeto', 'Explorar', 'Perfil'];
    return Scaffold(
      appBar: AppBar(title: Text(titles[_index])),
      body: IndexedStack(index: _index, children: screens),
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: _index,
        onTap: _goToTab,
        items: const [
          BottomNavigationBarItem(
            icon: Icon(Icons.home),
            label: 'Início',
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.folder),
            label: 'Projetos',
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.add_circle_outline),
            label: 'Criar',
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.explore),
            label: 'Explorar',
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.person),
            label: 'Perfil',
          ),
        ],
      ),
    );
  }
}

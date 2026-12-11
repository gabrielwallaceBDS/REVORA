import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../models/project.dart';
import 'project_repository.dart';

/// Estado do app (MVP): projetos, curtidas, salvos e perfil.
/// Persistência local via [ProjectRepository]; o perfil fica em
/// SharedPreferences. Nada aqui fala com servidor — ver README.
class RevoraStore extends ChangeNotifier {
  final ProjectRepository repository;

  RevoraStore({ProjectRepository? repository})
      : repository = repository ?? LocalProjectRepository();

  List<Project> _projects = [];
  bool _loaded = false;
  String _userName = 'Gabriel';
  String _userBio =
      'Criador no REVORA. Projetos de carros, jogos e outras criações.';

  List<Project> get projects => List.unmodifiable(_projects);
  bool get loaded => _loaded;
  String get userName => _userName;
  String get userBio => _userBio;

  List<Project> get myProjects =>
      _projects.where((p) => !p.isExample).toList();

  List<Project> get publicProjects =>
      _projects.where((p) => p.visibility == ProjectVisibility.publico).toList();

  int get totalLikes =>
      _projects.fold<int>(0, (sum, p) => sum + p.likes);

  Future<void> load() async {
    final prefs = await SharedPreferences.getInstance();
    _userName = prefs.getString('revora_profile_name') ?? _userName;
    _userBio = prefs.getString('revora_profile_bio') ?? _userBio;
    _projects = await repository.loadProjects();
    _loaded = true;
    notifyListeners();
  }

  Future<void> _persist() async {
    await repository.saveProjects(_projects);
    notifyListeners();
  }

  Future<void> addProject(Project project) async {
    _projects = [project, ..._projects];
    await _persist();
  }

  Future<void> updateProject(Project updated) async {
    _projects = _projects
        .map((p) => p.id == updated.id ? updated : p)
        .toList();
    await _persist();
  }

  Future<void> deleteProject(String id) async {
    _projects = _projects.where((p) => p.id != id).toList();
    await _persist();
  }

  Future<void> addUpdate(String projectId, ProjectUpdate update) async {
    final project =
        _projects.firstWhere((p) => p.id == projectId);
    final updated = project.copyWith(
      updates: [...project.updates, update],
      updatedAt: DateTime.now(),
    );
    await updateProject(updated);
  }

  Future<void> toggleLike(String projectId) async {
    final project =
        _projects.firstWhere((p) => p.id == projectId);
    final liked = !project.liked;
    await updateProject(project.copyWith(
      liked: liked,
      likes: project.likes + (liked ? 1 : -1),
    ));
  }

  Future<void> toggleSave(String projectId) async {
    final project =
        _projects.firstWhere((p) => p.id == projectId);
    await updateProject(project.copyWith(saved: !project.saved));
  }

  Future<void> updateProfile(String name, String bio) async {
    _userName = name.trim().isEmpty ? _userName : name.trim();
    _userBio = bio.trim();
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('revora_profile_name', _userName);
    await prefs.setString('revora_profile_bio', _userBio);
    notifyListeners();
  }
}

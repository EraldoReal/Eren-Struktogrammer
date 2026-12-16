import type { ProjectDocument } from '../model/types.ts';

/** A project in which nothing has happened yet (the start screen lies over it). */
export function isPristineProject(project: ProjectDocument): boolean {
  return (
    !project.dirty &&
    !project.filePath &&
    !project.pythonCode &&
    !project.javaCode &&
    !project.csharpCode &&
    !project.javascriptCode &&
    !project.taskText &&
    !project.testCases?.length &&
    project.diagrams.every((d) => d.nodes.length === 0 && !d.dirty && !d.filePath)
  );
}

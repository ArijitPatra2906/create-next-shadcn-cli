#!/usr/bin/env node

import inquirer from 'inquirer'
import path from 'path'
import fs from 'fs-extra'
import { execa } from 'execa'
import ora from 'ora'
import chalk from 'chalk'

async function run(cmd, args, opts = {}) {
  await execa(cmd, args, { stdio: 'inherit', timeout: 300000, ...opts })
}

function detectPkgManager() {
  const ua = process.env.npm_config_user_agent || ''
  if (ua.includes('bun')) return 'bun'
  if (ua.includes('pnpm')) return 'pnpm'
  if (ua.includes('yarn')) return 'yarn'
  return 'npm'
}

async function main() {
  console.log(
    chalk.bold.cyan('\n╔═══════════════════════════════════════════╗')
  )
  console.log(chalk.bold.cyan('║                                           ║'))
  console.log(
    chalk.bold.cyan('║  ') +
      chalk.bold.white('Next.js + shadcn/ui CLI Starter') +
      chalk.bold.cyan('     ║')
  )
  console.log(chalk.bold.cyan('║                                           ║'))
  console.log(
    chalk.bold.cyan('╚═══════════════════════════════════════════╝\n')
  )

  const pkgManager = detectPkgManager()
  console.log(
    chalk.dim(`Detected package manager: ${chalk.cyan(pkgManager)}\n`)
  )

  // Get project name from command line args
  let projectNameArg = process.argv[2]

  // Handle current directory cases
  if (projectNameArg === '.' || projectNameArg === './') {
    projectNameArg = path.basename(process.cwd())
  }

  const prompts = []

  // Only ask for project name if not provided
  if (!projectNameArg) {
    prompts.push({
      type: 'input',
      name: 'projectName',
      message: chalk.bold('What is your project name?'),
      default: 'my-app',
      validate: (v) =>
        /^[a-z0-9-_]+$/i.test(v) ||
        chalk.red('Please use only letters, numbers, dashes, and underscores'),
      filter: (v) => v.trim(),
    })
  }

  prompts.push({
    type: 'checkbox',
    name: 'extras',
    message: chalk.bold('Select optional packages (use space to select):'),
    choices: [
      {
        name: chalk.cyan('axios') + chalk.dim(' - Promise-based HTTP client'),
        value: 'axios',
      },
      {
        name:
          chalk.cyan('zod') +
          chalk.dim(' - TypeScript-first schema validation'),
        value: 'zod',
      },
      {
        name:
          chalk.cyan('react-hook-form') +
          chalk.dim(' - Performant form validation'),
        value: 'react-hook-form',
      },
    ],
  })

  const answers = await inquirer.prompt(prompts)

  const projectName = projectNameArg || answers.projectName
  const { extras } = answers

  // Handle current directory
  const isCurrentDir = process.argv[2] === '.' || process.argv[2] === './'
  const projectPath = isCurrentDir ? process.cwd() : path.join(process.cwd(), projectName)

  console.log('\n' + chalk.bold.blue('━━━ Starting Project Setup ━━━\n'))

  try {
    const createArgs = [
      'create-next-app@latest',
      isCurrentDir ? '.' : projectName,
      '--ts',
      '--tailwind',
      '--eslint',
      '--app',
      '--src-dir',
      '--import-alias',
      '@/*',
      '--yes',
      '--skip-install',
    ]
    if (pkgManager === 'npm') createArgs.push('--use-npm')
    if (pkgManager === 'yarn') createArgs.push('--use-yarn')
    if (pkgManager === 'pnpm') createArgs.push('--use-pnpm')
    if (pkgManager === 'bun') createArgs.push('--use-bun')

    await run('npx', createArgs)
  } catch (e) {
    console.error(chalk.red(`Failed: ${e.message}`))
    process.exit(1)
  }

  if (!isCurrentDir) {
    process.chdir(projectPath)
  }

  const sp1 = ora({
    text: 'Installing dependencies...',
    spinner: 'dots',
  }).start()
  try {
    await run(pkgManager, ['install'])
    sp1.succeed(chalk.green('Dependencies installed'))
  } catch {
    sp1.fail(chalk.red('Failed to install dependencies'))
    process.exit(1)
  }

  const allDeps = ['lucide-react', 'clsx', ...extras]
  if (allDeps.length) {
    const sp2 = ora({
      text: `Adding packages: ${chalk.cyan(allDeps.join(', '))}`,
      spinner: 'dots',
    }).start()
    try {
      const cmd = pkgManager === 'npm' ? 'install' : 'add'
      await run(pkgManager, [cmd, ...allDeps])
      sp2.succeed(chalk.green('Packages added'))
    } catch {
      sp2.fail(chalk.red('Failed to add packages'))
      process.exit(1)
    }
  }

  const sp3 = ora({
    text: 'Initializing shadcn/ui...',
    spinner: 'dots',
  }).start()
  try {
    await run('npx', ['shadcn@latest', 'init', '-d', '-y'])
    sp3.text = 'Adding UI components (button, card)...'
    await run('npx', ['shadcn@latest', 'add', 'button', 'card', '-y', '-o'])
    sp3.succeed(chalk.green('shadcn/ui configured'))
  } catch {
    sp3.fail(chalk.red('Failed to configure shadcn/ui'))
    process.exit(1)
  }

  // Update layout.tsx to fix hydration warning
  const layoutFile = path.join(projectPath, 'src/app/layout.tsx')
  const layoutContent = await fs.readFile(layoutFile, 'utf8')
  const updatedLayout = layoutContent.replace(
    '<html lang="en">',
    '<html lang="en" suppressHydrationWarning>'
  )
  await fs.writeFile(layoutFile, updatedLayout, 'utf8')

  // Create improved home page
  const homeFile = path.join(projectPath, 'src/app/page.tsx')
  await fs.writeFile(
    homeFile,
    `import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Sparkles, Zap, Code2 } from "lucide-react";

export default function Home() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-background via-background to-muted/20">
      <div className="max-w-4xl w-full space-y-8">
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
            Welcome to{" "}
            <span className="bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
              Your Project
            </span>
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Built with Next.js, TypeScript, Tailwind CSS, and shadcn/ui
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <Sparkles className="h-8 w-8 mb-2 text-blue-600" />
              <CardTitle>Next.js 15</CardTitle>
              <CardDescription>
                The React framework for production with App Router and Server Components
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <Zap className="h-8 w-8 mb-2 text-violet-600" />
              <CardTitle>shadcn/ui</CardTitle>
              <CardDescription>
                Beautiful, accessible components built with Radix UI and Tailwind
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <Code2 className="h-8 w-8 mb-2 text-pink-600" />
              <CardTitle>TypeScript</CardTitle>
              <CardDescription>
                Type-safe development with full IntelliSense support
              </CardDescription>
            </CardHeader>
          </Card>
        </div>

        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle>Ready to Build Something Amazing?</CardTitle>
            <CardDescription>
              Start by editing <code className="text-sm font-mono bg-muted px-1 py-0.5 rounded">src/app/page.tsx</code>
            </CardDescription>
          </CardHeader>
          <CardContent className="flex gap-4">
            <Button size="lg" className="flex-1">
              Get Started
            </Button>
            <Button size="lg" variant="outline" className="flex-1">
              Documentation
            </Button>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}`,
    'utf8'
  )

  console.log(
    '\n' + chalk.bold.green('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  )
  console.log(chalk.bold.green('✓ Project created successfully!'))
  console.log(chalk.bold.green('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n'))

  console.log(chalk.bold('Next steps:\n'))
  if (isCurrentDir) {
    console.log(`  ${chalk.dim('1.')} ${chalk.cyan(`${pkgManager} run dev`)}`)
    console.log(
      `  ${chalk.dim('2.')} Open ${chalk.cyan('http://localhost:3000')}\n`
    )
  } else {
    console.log(`  ${chalk.dim('1.')} ${chalk.cyan(`cd ${projectName}`)}`)
    console.log(`  ${chalk.dim('2.')} ${chalk.cyan(`${pkgManager} run dev`)}`)
    console.log(
      `  ${chalk.dim('3.')} Open ${chalk.cyan('http://localhost:3000')}\n`
    )
  }

  if (extras.length > 0) {
    console.log(chalk.dim(`Installed extras: ${extras.join(', ')}\n`))
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})

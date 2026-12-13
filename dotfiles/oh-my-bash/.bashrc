# Source local, non-versioned configurations
if [ -f ~/.localrc ]; then
    . ~/.localrc
fi
# Enable the subsequent settings only in interactive sessions
case $- in
  *i*) ;;
    *) return;;
esac

# Path to your oh-my-bash installation.
export OSH=$HOME'/.oh-my-bash'

# Set name of the theme to load. Optionally, if you set this to "random"
# it'll load a random theme each time that oh-my-bash is loaded.
OSH_THEME="sexy"

# Uncomment the following line to use case-sensitive completion.
# CASE_SENSITIVE="true"

# Uncomment the following line to use hyphen-insensitive completion. Case
# sensitive completion must be off. _ and - will be interchangeable.
# HYPHEN_INSENSITIVE="true"

# Uncomment the following line to disable bi-weekly auto-update checks.
DISABLE_AUTO_UPDATE="true"

# Uncomment the following line to change how often to auto-update (in days).
# export UPDATE_OSH_DAYS=13

# Uncomment the following line to disable colors in ls.
# DISABLE_LS_COLORS="true"

# Uncomment the following line to disable auto-setting terminal title.
# DISABLE_AUTO_TITLE="true"

# Uncomment the following line to enable command auto-correction.
ENABLE_CORRECTION="true"

# Uncomment the following line to display red dots whilst waiting for completion.
# COMPLETION_WAITING_DOTS="true"

# Uncomment the following line if you want to disable marking untracked files
# under VCS as dirty. This makes repository status check for large repositories
# much, much faster.
# DISABLE_UNTRACKED_FILES_DIRTY="true"

# Uncomment the following line if you want to change the command execution time
# stamp shown in the history command output.  One of the following values can
# be used to specify the timestamp format.
# * 'mm/dd/yyyy'     # mm/dd/yyyy + time
# * 'dd.mm.yyyy'     # dd.mm.yyyy + time
# * 'yyyy-mm-dd'     # yyyy-mm-dd + time
# * '[mm/dd/yyyy]'   # [mm/dd/yyyy] + [time] with colors
# * '[dd.mm.yyyy]'   # [dd.mm.yyyy] + [time] with colors
# * '[yyyy-mm-dd]'   # [yyyy-mm-dd] + [time] with colors
# If not set, the default value is 'yyyy-mm-dd'.
# HIST_STAMPS='yyyy-mm-dd'

# Uncomment the following line if you do not want OMB to overwrite the existing
# aliases by the default OMB aliases defined in lib/*.sh
# OMB_DEFAULT_ALIASES="check"

# Would you like to use another custom folder than $OSH/custom?
# OSH_CUSTOM=/path/to/new-custom-folder

# To disable the uses of "sudo" by oh-my-bash, please set "false" to
# this variable.  The default behavior for the empty value is "true".
OMB_USE_SUDO=true

# Which completions would you like to load? (completions can be found in ~/.oh-my-bash/completions/*)
# Custom completions may be added to ~/.oh-my-bash/custom/completions/
# Example format: completions=(ssh git bundler gem pip pip3)
# Add wisely, as too many completions slow down shell startup.
completions=(
)

# Which aliases would you like to load? (aliases can be found in ~/.oh-my-bash/aliases/*)
# Custom aliases may be added to ~/.oh-my-bash/custom/aliases/
# Example format: aliases=(vagrant composer git-avh)
# Add wisely, as too many aliases slow down shell startup.
aliases=(
  general
  ytdl
)

# Which plugins would you like to load? (plugins can be found in ~/.oh-my-bash/plugins/*)
# Custom plugins may be added to ~/.oh-my-bash/custom/plugins/
# Example format: plugins=(rails git textmate ruby lighthouse)
# Add wisely, as too many plugins slow down shell startup.
plugins=(
)

# Which plugins would you like to conditionally load? (plugins can be found in ~/.oh-my-bash/plugins/*)
# Custom plugins may be added to ~/.oh-my-bash/custom/plugins/
# Example format: 
#  if [ "$DISPLAY" ] || [ "$SSH" ]; then
#      plugins+=(tmux-autoattach)
#  fi

source "$OSH"/oh-my-bash.sh

# User configuration
# export MANPATH="/usr/local/man:$MANPATH"

# You may need to manually set your language environment
export LANG=pt_BR.UTF-8
export PATH="$HOME/bin:$PATH"
export PATH="$HOME/.local/bin:$PATH"

if [ -d /usr/local/cuda-12.8 ]; then
  export PATH=/usr/local/cuda-12.8/bin${PATH:+:${PATH}}
  export LD_LIBRARY_PATH=/usr/local/cuda-12.8/lib64${LD_LIBRARY_PATH:+:${LD_LIBRARY_PATH}}
fi

# Preferred editor for local and remote sessions
if [[ -n $SSH_CONNECTION ]]; then
  export EDITOR='nvim'
else
  export EDITOR='vim'
fi

uv_use() {
  local ver="${1:-3.11}"
  local pybin
  pybin="$(uv python list 2>/dev/null | grep "cpython-${ver}" | head -1 | awk '{print $NF}')"
  if [[ -z "$pybin" || "$pybin" == *"<download available>"* ]]; then
    echo "Installing Python ${ver}..."
    uv python install "$ver"
    pybin="$(uv python list 2>/dev/null | grep "cpython-${ver}" | head -1 | awk '{print $NF}')"
  fi
  export PATH="${pybin%/*}:$PATH"
  echo "Using $(python3 --version) from ${pybin%/*}"
}

zstack() {
  if [ "$#" -lt 2 ]; then
    echo "Usage: zstack <search_term> \"<command_to_run>\""
    echo "Example: zstack api \"nvim .\""
    return 1
  fi

  local search_term="$1"
  local command_to_run="$2"
  local PANE_IDS_FILE="/tmp/zellij_pane_ids_$$"

  touch "$PANE_IDS_FILE"

  find . -mindepth 1 -maxdepth 1 -type d -name "*${search_term}*" -print0 | xargs -0 -I {} \
    zellij action new-pane --cwd {} -- bash -c "echo \$ZELLIJ_PANE_ID >> '$PANE_IDS_FILE' && exec ${command_to_run}"

  sleep 0.2

  local pane_count
  pane_count=$(wc -l < "$PANE_IDS_FILE")
  if [ "$pane_count" -gt 1 ]; then
    zellij action stack-panes -- $(tr '\n' ' ' < "$PANE_IDS_FILE")
  fi

  rm "$PANE_IDS_FILE"
}

delete_branches() {
	deleted_branches=$(git branch -l | awk '/^[*]/{print $2} !/^[*]/{print $1}')

	for branch in $deleted_branches; do
		if ! git rev-parse --verify --quiet --symbolic origin/$branch > /dev/null; then
			git branch -d $branch
		fi
	done
}

_gf() {
	git fetch -p && git switch main && git pull origin main
	if [ "$1" = "-m" ]; then
		return
	fi
	delete_branches
}

google() {
    if [[ $# -eq 0 ]]; then
        echo "Usage: google \"<your question>\"" >&2
        return 1
    fi
    local tmp
    tmp=$(mktemp)
    opencode run --format json --command google "$*" 2>/dev/null | \
      tee "$tmp" | jq -r 'select(.type == "text") | .part.text'
    opencode session delete "$(head -1 "$tmp" | jq -r '.sessionID')" 2>/dev/null
    rm -f "$tmp"
}

# Compilation flags
# export ARCHFLAGS="-arch x86_64"

# ssh
# export SSH_KEY_PATH="~/.ssh/rsa_id"

# Set personal aliases, overriding those provided by oh-my-bash libs,
# plugins, and themes. Aliases can be placed here, though oh-my-bash
# users are encouraged to define aliases within the OSH_CUSTOM folder.
# For a full list of active aliases, run `alias`.
#
# Example aliases
# Comandos pra configurar o bash
alias bashconfig="v ~/.bashrc"
alias ohmybash="v ~/.oh-my-bash"

# Comandos pro vim
alias v='nvim'
alias sv='sudo -E nvim'

# Comandos pro git
alias gc='git commit -m'
alias ga='git add'
alias gs='git status'
alias gb='git branch'
alias gp='git push origin'
alias gf='_gf'

# Comandos pra ajudar na navegação no cli
alias cl='_cl() { cd "$1"; la; }; _cl'
alias la='eza --header --tree --level=1 --long --no-time --icons --all --group-directories-first'
alias ll='eza -l --icons --group-directories-first'
alias ls='eza --icons'

# Comandos pra imitar a saída do vim
alias :wq='exit'
alias :q='exit'
alias :qa='exit'

# Comando pra mudar a versão do php localmente
alias php-version='_php-version() { sudo update-alternatives --set php /usr/bin/php"$1"; }; _php-version'

# Comando pro laravel sail
alias sail='[ -f sail ] && sh sail || sh vendor/bin/sail'

# Claude Code com a conta da empresa (config separada em ~/.claude-work)
alias claude-work='CLAUDE_CONFIG_DIR="$HOME/.claude-work" claude'



# Rust Cargo
[ -f "$HOME/.cargo/env" ] && . "$HOME/.cargo/env"

# bash_completion. The alacritty package brings its own, this one is from the old source build.
[ -f ~/.bash_completion/alacritty ] && source ~/.bash_completion/alacritty

# go
export PATH=$PATH:/usr/local/go/bin



# zellij auto-start
# Optimized for auto-attach: always attach to 'main' or create it.
zellij_auto_start() {
  # Prevent nesting inside existing Zellij, Neovim terminal, or IDE integrated terminals
  if [ -z "$ZELLIJ" ] && [ -z "$NVIM" ] && [ "$TERM_PROGRAM" != "vscode" ]; then
    if [[ $- == *i* ]]; then
      # Attach to 'main' session, or create it if it doesn't exist (-c).
      zellij attach -c main
    fi
  fi
}

# Execute the function to start Zellij on terminal launch
zellij_auto_start

#
# Installation:
#
# Via shell config file  ~/.bashrc  (or ~/.zshrc)
#
#   Append the contents to config file
#   'source' the file in the config file
#
# You may also have a directory on your system that is configured
#    for completion files, such as:
#
#    /usr/local/etc/bash_completion.d/


export PATH="$HOME/zig-linux-x86_64-0.13.0:$PATH"

# opencode
export PATH=/home/brimmar/.opencode/bin:$PATH


# Added by Antigravity CLI installer
export PATH="/home/brimmar/.local/bin:$PATH"

# >>> grok installer >>>
export PATH="$HOME/.grok/bin:$PATH"
[[ -r "$HOME/.grok/completions/bash/grok.bash" ]] && source "$HOME/.grok/completions/bash/grok.bash"
# <<< grok installer <<<

# Vite+ bin (https://viteplus.dev)
if [ -f "$HOME/.config/vite-plus/env" ]; then
    . "$HOME/.config/vite-plus/env"
elif [ -f "$HOME/.vite-plus/env" ]; then
    . "$HOME/.vite-plus/env"
fi

# Qwen Code PATH block begin
export PATH='/home/brimmar/.local/bin':$PATH
# Qwen Code PATH block end

# >>> zellij OSC 133 shell integration >>>
# Semantic prompt markers so zellij can tell when a command starts, ends and
# whether it failed. Remove this block to disable.
if [[ $- == *i* ]]; then
    __zellij_133_precmd() {   # runs first: report the exit status of the last command
        local ret=$?
        printf '\033]133;D;%s\a' "$ret"
        __zellij_133_armed=0
    }
    __zellij_133_arm() {      # runs last: re-add markers, then arm the exec hook
        [[ $PS1 == *'133;A'* ]] || PS1='\[\e]133;A\a\]'"$PS1"'\[\e]133;B\a\]'
        __zellij_133_armed=1
    }
    __zellij_133_preexec() {  # before each command runs
        [[ ${__zellij_133_armed:-0} == 1 ]] || return
        __zellij_133_armed=0
        printf '\033]133;C\a'
    }
    if [[ $(declare -p PROMPT_COMMAND 2>/dev/null) == "declare -a"* ]]; then
        PROMPT_COMMAND=(__zellij_133_precmd "${PROMPT_COMMAND[@]}" __zellij_133_arm)
    else
        PROMPT_COMMAND="__zellij_133_precmd${PROMPT_COMMAND:+;$PROMPT_COMMAND};__zellij_133_arm"
    fi
    trap '__zellij_133_preexec' DEBUG
fi
# <<< zellij OSC 133 shell integration <<<

# Resend CLI
export PATH="$HOME/.resend/bin:$PATH"

# Emit OSC 8 hyperlinks even when the terminal doesn't advertise support (Alacritty)
export FORCE_HYPERLINK=1

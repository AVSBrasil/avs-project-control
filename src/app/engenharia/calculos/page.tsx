            <RefreshCw className="mt-0.5 h-5 w-5 text-blue-600" />
            <div>
              <p className="text-sm font-medium text-slate-800">
                Enlaces com alteração
              </p>
              <p className="text-xs text-slate-500">
                Criar nova revisão e preservar o histórico.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-lg bg-slate-50 p-3">
            <AlertCircle className="mt-0.5 h-5 w-5 text-amber-600" />
            <div>
              <p className="text-sm font-medium text-slate-800">
                Enlaces ausentes no CSV
              </p>
              <p className="text-xs text-slate-500">
                Manter a revisão atual e sinalizar como não encontrado.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* INFORMAÇÃO */}
      <section className="rounded-xl border border-blue-200 bg-blue-50 p-5">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 text-blue-700" />
          <div>
            <h3 className="font-semibold text-blue-900">
              Importação restrita ao projeto selecionado
            </h3>
            <p className="mt-1 text-sm text-blue-800">
              A leitura considera todos os enlaces do arquivo. Na etapa
              seguinte, a comparação e as revisões serão vinculadas
              exclusivamente ao projeto selecionado, preservando o histórico
              dos demais projetos.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { X, Banknote } from 'lucide-react';

interface Expense {
  id: string;
  amount: number;
  payer: string;
  expenseType: string;
  splitType: string;
  splitWith: string[];
  date: string;
}

interface Settlement {
  from: string;
  to: string;
  amount: number;
}

const MEMBERS = ['瑋', '博', '帆'];
const EXPENSE_TYPES = ['餐飲', '購物', '借款', '交通'];

export default function Home() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [amount, setAmount] = useState('');
  const [payer, setPayer] = useState('');
  const [expenseType, setExpenseType] = useState('');
  const [splitType, setSplitType] = useState('全部分攤');
  const [splitWith, setSplitWith] = useState<string[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]);

  // 計算結算
  useEffect(() => {
    const newSettlements: Settlement[] = [];
    const balances: { [key: string]: number } = {};

    // 初始化餘額
    MEMBERS.forEach(member => {
      balances[member] = 0;
    });

    // 計算每個人的欠款
    expenses.forEach(expense => {
      if (expense.splitType === '全部分攤') {
        // 全部分攤：每個人平均分擔
        const amountPerPerson = expense.amount / MEMBERS.length;
        MEMBERS.forEach(member => {
          if (member === expense.payer) {
            balances[member] += expense.amount - amountPerPerson;
          } else {
            balances[member] -= amountPerPerson;
          }
        });
      } else if (expense.splitType === '跟誰分攤' || expense.splitType === '借錢給誰') {
        // 跟誰分攤/借款：只有支付者和選中的人
        const participants = [expense.payer, ...expense.splitWith];
        const amountPerPerson = expense.amount / participants.length;
        participants.forEach(member => {
          if (member === expense.payer) {
            balances[member] += expense.amount - amountPerPerson;
          } else {
            balances[member] -= amountPerPerson;
          }
        });
      } else if (expense.splitType === '還款給誰') {
        // 還款給誰：支付者欠選中的人（欠款減少）
        expense.splitWith.forEach(member => {
          balances[expense.payer] += expense.amount / expense.splitWith.length;
          balances[member] -= expense.amount / expense.splitWith.length;
        });
      }
    });

    // 轉換為結算清單
    MEMBERS.forEach(from => {
      MEMBERS.forEach(to => {
        if (from !== to && balances[from] < 0) {
          const amount = Math.min(Math.abs(balances[from]), balances[to] || 0);
          if (amount > 0) {
            newSettlements.push({ from, to, amount });
            balances[from] += amount;
            balances[to] -= amount;
          }
        }
      });
    });

    setSettlements(newSettlements);
  }, [expenses]);

  const handleAddExpense = () => {
    if (!amount || !payer || !expenseType) {
      alert('請填寫所有必填欄位');
      return;
    }

      if ((splitType === '跟誰分攤' || splitType === '借錢給誰' || splitType === '還款給誰') && splitWith.length === 0) {
        alert('請選擇分帳人員');
        return;
      }

    const newExpense: Expense = {
      id: Date.now().toString(),
      amount: parseFloat(amount),
      payer,
      expenseType,
      splitType,
      splitWith,
      date: new Date().toLocaleString('zh-TW')
    };

    setExpenses([...expenses, newExpense]);
    
    // 重置表單
    setAmount('');
    setPayer('');
    setExpenseType('');
    setSplitType('全部分攤');
    setSplitWith([]);
  };

  const handleDeleteExpense = (id: string) => {
    setExpenses(expenses.filter(e => e.id !== id));
  };

  const handleSplitWithChange = (member: string) => {
    // 單選模式：只能選一個
    setSplitWith([member]);
  };

  const handleSplitWithMultiChange = (member: string, checked: boolean) => {
    // 複選模式：用於「還款給誰」
    if (checked) {
      setSplitWith([...splitWith, member]);
    } else {
      setSplitWith(splitWith.filter(m => m !== member));
    }
  };

  // 判斷是否為複選模式
      const isMultiSelect = splitType === '還款給誰' || splitType === '借錢給誰';

  return (
    <div className="min-h-screen bg-[#FFFBF7] pb-8">
      {/* 頂部標題 */}
      <div className="sticky top-0 bg-white shadow-sm border-b border-[#E8DDD8] z-10">
        <div className="max-w-md mx-auto px-4 py-4 flex items-center justify-center relative">
          <div className="flex items-center gap-2">
            <span className="text-2xl">⛩️</span>
            <h1 className="text-3xl font-black text-[#3D3D3D]" style={{ fontFamily: "'Zen Kaku Gothic Antique', sans-serif" }}>記帳系統</h1>
            <span className="text-2xl">⛩️</span>
          </div>
          <div className="absolute right-4 flex items-center gap-1">
            <span className="text-xs text-[#7A7A7A]">即時同步</span>
            <span className="inline-block w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
          </div>
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 py-6 space-y-6">
        {/* 記帳表單 */}
        <div className="bg-white rounded-2xl shadow-sm p-6 border border-[#E8DDD8] space-y-4">
          {/* 金額輸入 - 大字標題 */}
          <div>
            <div className="flex items-center gap-3 mb-3">
              <Banknote className="w-8 h-8 text-[#8B6F47]" />
              <label className="text-2xl font-black text-[#3D3D3D]" style={{ fontFamily: "'Zen Kaku Gothic Antique', sans-serif" }}>
                金額 (JPY)
              </label>
            </div>
            <Input
              type="number"
              placeholder="輸入金額"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="bg-[#F5E6E8] border-[#E8DDD8] text-[#3D3D3D] placeholder-[#7A7A7A] text-lg"
            />
          </div>

          {/* 支付人選擇 */}
          <div>
            <label className="block text-sm font-medium text-[#3D3D3D] mb-2">
              支付人
            </label>
            <Select value={payer} onValueChange={setPayer}>
              <SelectTrigger className="bg-[#F5E6E8] border-[#E8DDD8] text-[#3D3D3D]">
                {payer ? (
                  <div className="flex items-center gap-2">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center text-white text-xs font-bold ${
                      payer === '瑋' ? 'bg-[#C41E3A]' :
                      payer === '博' ? 'bg-[#1a1a1a]' :
                      payer === '帆' ? 'bg-[#003DA5]' : ''
                    }`}>{payer}</div>
                    <span>{payer}</span>
                  </div>
                ) : (
                  <SelectValue placeholder="選擇支付人" />
                )}
              </SelectTrigger>
              <SelectContent>
                {MEMBERS.map(member => (
                  <SelectItem key={member} value={member}>
                    <div className="flex items-center gap-2">
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center text-white text-xs font-bold ${
                        member === '瑋' ? 'bg-[#C41E3A]' :
                        member === '博' ? 'bg-[#1a1a1a]' :
                        member === '帆' ? 'bg-[#003DA5]' : ''
                      }`}>{member}</div>
                      <span>{member}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* 分帳類型 - 上面 */}
          <div>
            <label className="block text-sm font-medium text-[#3D3D3D] mb-2">
              分帳類型
            </label>
            <Select value={splitType} onValueChange={setSplitType}>
              <SelectTrigger className="bg-[#F5E6E8] border-[#E8DDD8] text-[#3D3D3D]">
                <SelectValue placeholder="選擇分帳類型" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="全部分攤">全部分攤</SelectItem>
                <SelectItem value="跟誰分攤">跟誰分攤</SelectItem>
                <SelectItem value="借錢給誰">借錢給誰</SelectItem>
                <SelectItem value="還款給誰">還款給誰</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* 帳務類型 - 下面 */}
          <div>
            <label className="block text-sm font-medium text-[#3D3D3D] mb-2">
              帳務類型
            </label>
            <Select value={expenseType} onValueChange={setExpenseType}>
              <SelectTrigger className="bg-[#F5E6E8] border-[#E8DDD8] text-[#3D3D3D]">
                <SelectValue placeholder="選擇帳務類型" />
              </SelectTrigger>
              <SelectContent>
                {EXPENSE_TYPES.map(type => (
                  <SelectItem key={type} value={type}>{type}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* 分帳人員選擇 */}
          {splitType !== '全部分攤' && (
            <div>
              <label className="block text-sm font-medium text-[#3D3D3D] mb-3">
                {splitType === '還款給誰' ? '還款給' : '分帳人員'} {isMultiSelect ? '(複選)' : '(單選)'}
              </label>
              <div className="space-y-2">
                {MEMBERS.filter(m => m !== payer).map(member => (
                  <div key={member} className="flex items-center gap-3 p-3 bg-[#F5E6E8] rounded-lg">
                    {isMultiSelect ? (
                      <>
                        <Checkbox
                          id={member}
                          checked={splitWith.includes(member)}
                          onCheckedChange={(checked) => handleSplitWithMultiChange(member, checked as boolean)}
                          className="border-[#8B6F47]"
                        />
                        <label htmlFor={member} className="text-[#3D3D3D] cursor-pointer flex-1">
                          {member}
                        </label>
                      </>
                    ) : (
                      <>
                        <input
                          type="radio"
                          id={member}
                          name="splitWith"
                          value={member}
                          checked={splitWith.includes(member)}
                          onChange={() => handleSplitWithChange(member)}
                          className="w-4 h-4 cursor-pointer accent-[#8B6F47]"
                        />
                        <label htmlFor={member} className="text-[#3D3D3D] cursor-pointer flex-1">
                          {member}
                        </label>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 新增按鈕 */}
          <Button
            onClick={handleAddExpense}
            className="w-full bg-[#8B6F47] hover:bg-[#7A5F3F] text-white font-semibold py-3 rounded-lg transition-all duration-200"
          >
            新增記帳
          </Button>
        </div>

        {/* 即時帳務 */}
        <div className="bg-white rounded-2xl shadow-sm p-6 border border-[#E8DDD8]">
          <h2 className="text-lg font-bold text-[#3D3D3D] mb-4">即時帳務</h2>
          {settlements.length === 0 ? (
            <p className="text-[#7A7A7A] text-center py-6">暫無結算記錄</p>
          ) : (
            <div className="space-y-3">
              {settlements.map((settlement, idx) => {
                const getNameBgColor = (name: string) => {
                  if (name === '博') return 'bg-[#1a1a1a]';
                  if (name === '帆') return 'bg-[#003DA5]';
                  if (name === '瑋') return 'bg-[#C41E3A]';
                  return 'bg-[#F5E6E8]';
                };
                return (
                  <div key={idx} className="flex items-center justify-between p-3 bg-[#F5E6E8] rounded-lg">
                    <div className="flex items-center gap-2">
                      <div className={`${getNameBgColor(settlement.from)} rounded-full w-16 h-16 flex items-center justify-center text-white font-black text-2xl shadow-md`}>{settlement.from}</div>
                      <span className="text-[#7A7A7A] font-bold text-lg">欠</span>
                      <div className={`${getNameBgColor(settlement.to)} rounded-full w-16 h-16 flex items-center justify-center text-white font-black text-2xl shadow-md`}>{settlement.to}</div>
                    </div>
                    <span className="text-[#D97E6F] font-bold">¥{settlement.amount.toFixed(0)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 記錄 - 改成兩字 */}
        <div className="bg-white rounded-2xl shadow-sm p-6 border border-[#E8DDD8]">
          <h2 className="text-lg font-bold text-[#3D3D3D] mb-4">記錄</h2>
          {expenses.length === 0 ? (
            <p className="text-[#7A7A7A] text-center py-6">暫無記錄</p>
          ) : (
            <div className="space-y-3">
              {expenses.map(expense => (
                <div key={expense.id} className="flex items-start justify-between p-4 bg-[#F5E6E8] rounded-lg hover:shadow-md transition-shadow">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-semibold text-[#8B6F47]">{expense.expenseType}</span>
                      <span className="text-xs text-[#7A7A7A]">{expense.date}</span>
                    </div>
                    <div className="text-sm text-[#3D3D3D]">
                      {expense.payer} 支付 ¥{expense.amount.toFixed(0)}
                    </div>
                    <div className="text-xs text-[#7A7A7A] mt-1">
                      {expense.splitType === '全部分攤' 
                        ? '全部分攤' 
                        : `${expense.splitType}: ${expense.splitWith.join(', ')}`}
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteExpense(expense.id)}
                    className="ml-3 p-1 hover:bg-white rounded-md transition-colors"
                  >
                    <X className="w-5 h-5 text-[#D97E6F]" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
